import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { google } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';
import { PrismaService } from '../prisma/prisma.service';
import { TicketFolder, TicketStatus } from '@prisma/client';
import { SyncGmailDto } from './dto/sync-gmail.dto';

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
];

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  // A fresh OAuth2Client per call, never a shared instance field. This
  // service is a singleton (one instance for the whole app), so a shared,
  // mutable client whose credentials are set via setCredentials() would be a
  // real race condition: User A's connect/sync and User B's connect/sync can
  // run concurrently, and each setCredentials() call overwrites the other's
  // tokens on the *same* object mid-request. Building a new client per call
  // keeps each request's credentials fully isolated.
  private createOAuthClient(): OAuth2Client {
    return new google.auth.OAuth2(
      this.config.get<string>('gmail.clientId'),
      this.config.get<string>('gmail.clientSecret'),
      this.config.get<string>('gmail.redirectUri'),
    ) as OAuth2Client;
  }

  // Google's OAuth `state` param is the only piece of data that survives the
  // round trip to Google and back to our public (unauthenticated) /callback
  // route — there is no Authorization header on that redirect. We encode the
  // authenticated user's id + where to send their browser afterwards into an
  // HMAC-signed state string (keyed on the JWT access secret, which is
  // already a server-only secret never exposed to the client) so the
  // callback can trust it without needing a session or extra DB round trip,
  // and without any other service/route being able to forge it.
  private encodeState(userId: string, redirectTo: string): string {
    const payload = Buffer.from(JSON.stringify({ userId, redirectTo })).toString('base64url');
    const sig = this.sign(payload);
    return `${payload}.${sig}`;
  }

  decodeState(state: string | undefined): { userId: string | null; redirectTo: string | null } {
    if (!state) return { userId: null, redirectTo: null };
    const [payload, sig] = state.split('.');
    const expected = payload ? this.sign(payload) : '';
    const valid =
      !!payload &&
      !!sig &&
      expected.length === sig.length &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
    if (!valid) {
      this.logger.warn('Rejected OAuth callback with invalid/missing state signature');
      return { userId: null, redirectTo: null };
    }
    try {
      const { userId, redirectTo } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return { userId, redirectTo };
    } catch {
      return { userId: null, redirectTo: null };
    }
  }

  private sign(payload: string): string {
    const secret = this.config.get<string>('jwt.accessSecret')!;
    const mac = createHmac('sha256', secret).update(payload).digest('base64url');
    return mac;
  }

  getAuthUrl(userId: string, redirectTo = '/inbox'): { authUrl: string } {
    const authUrl = this.createOAuthClient().generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES.join(' '),
      // 'consent' alone only forces Google's permission-grant screen, not the
      // account picker — if the browser already has an active Google session
      // (e.g. from a previous department connecting their Gmail), Google
      // silently reuses that same session/account instead of asking which
      // Google account to use this time. That's why every CRM login (admin,
      // sales, ...) ended up connected to the exact same Gmail inbox.
      // 'select_account consent' forces the account-chooser screen every
      // single time, so each department can deliberately pick its own Gmail
      // account (or the same one, if that's genuinely what they want).
      prompt: 'select_account consent',
      state: this.encodeState(userId, redirectTo),
    });
    return { authUrl };
  }

  async handleCallback(code: string, userId: string) {
    const client = this.createOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.access_token) {
      throw new UnauthorizedException('No access token returned from Google');
    }
    // Bug fix: the client must have the just-exchanged tokens attached
    // before it's used to call any Gmail API — getToken() only returns the
    // tokens, it does not attach them to the client automatically.
    client.setCredentials(tokens);

    const gmail = google.gmail({ version: 'v1', auth: client });
    const profile = await gmail.users.getProfile({ userId: 'me' });

    const account = await this.prisma.emailAccount.upsert({
      where: { userId },
      create: {
        userId,
        emailAddress: profile.data.emailAddress ?? '',
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? null,
        tokenExpiry: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : new Date(Date.now() + 3600 * 1000),
      },
      update: {
        accessToken: tokens.access_token,
        ...(tokens.refresh_token
          ? { refreshToken: tokens.refresh_token }
          : { refreshToken: { set: null } }),
        tokenExpiry: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : new Date(Date.now() + 3600 * 1000),
        updatedAt: new Date(),
      },
    });

    // Pull the first page of real inbox mail immediately so the Inbox screen
    // has something to show the moment Google redirects the user back,
    // rather than an empty mailbox until they separately find and click
    // "Sync now". A failure here must not fail the connect itself — the
    // account is already saved; the user can always sync manually afterwards.
    try {
      await this.syncEmails(userId, { maxResults: 50 });
    } catch (err) {
      this.logger.warn(`Initial sync after connecting Gmail failed for user ${userId}`, err as Error);
    }

    return account;
  }

  private async getGmailForUser(userId: string) {
    const account = await this.prisma.emailAccount.findUnique({
      where: { userId },
    });
    if (!account) {
      throw new NotFoundException('No Gmail account connected. Connect your Gmail first.');
    }

    const client = this.createOAuthClient();
    client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
      expiry_date: account.tokenExpiry.getTime(),
    });

    const now = Date.now();
    if (!account.refreshToken || now >= account.tokenExpiry.getTime() - 60_000) {
      if (!account.refreshToken) {
        throw new UnauthorizedException(
          'Gmail access token expired and no refresh token available. Re-connect your Gmail.',
        );
      }
      try {
        const { credentials } = await client.refreshAccessToken();
        await this.prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: credentials.access_token!,
            tokenExpiry: credentials.expiry_date
              ? new Date(credentials.expiry_date)
              : new Date(Date.now() + 3600 * 1000),
            updatedAt: new Date(),
          },
        });
        client.setCredentials({
          access_token: credentials.access_token,
          expiry_date: credentials.expiry_date
            ? new Date(credentials.expiry_date).getTime()
            : now + 3600 * 1000,
        });
      } catch (err) {
        this.logger.error('Failed to refresh Gmail token', err);
        throw new UnauthorizedException('Gmail token refresh failed. Re-connect your Gmail.');
      }
    }

    return google.gmail({ version: 'v1', auth: client });
  }

  async syncEmails(userId: string, dto: SyncGmailDto = {}) {
    const gmail = await this.getGmailForUser(userId);
    const maxResults = dto.maxResults ?? 50;

    const account = await this.prisma.emailAccount.findUnique({
      where: { userId },
    });
    if (!account) throw new NotFoundException('No Gmail account connected');

    const listRes = await gmail.users.messages.list({
      userId: 'me',
      maxResults,
      q: dto.fullSync ? undefined : 'in:inbox',
    });

    const messages = listRes.data.messages ?? [];
    if (messages.length === 0) {
      return { synced: 0, message: 'No new emails to sync' };
    }

    let synced = 0;
    for (const m of messages) {
      if (!m.id) continue;

      const existing = await this.prisma.ticket.findUnique({
        where: { gmailMessageId: m.id },
        include: {
          messages: {
            where: { side: 'IN' },
            orderBy: { sentAt: 'asc' as const },
            take: 1,
            include: { attachments: { select: { id: true } } },
          },
        },
      });

      // format: 'full' (not 'metadata') — 'metadata' only returns headers, so
      // the only text available was Gmail's own ~100-character `snippet`,
      // which is why every synced message's body used to be a single
      // truncated line. 'full' returns the MIME payload/parts needed to
      // extract the complete message text.
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: m.id,
        format: 'full',
      });

      const headers = msg.data.payload?.headers ?? [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

      const from = getHeader('From');
      const subject = getHeader('Subject');
      const date = getHeader('Date');

      const fromName = from.replace(/<[^>]*>/g, '').trim() || 'Unknown';
      const fullBody = this.extractMessageBody(msg.data.payload) || msg.data.snippet || '';
      const preview = msg.data.snippet ?? fullBody.slice(0, 120);
      // Gmail's own Date header is the real moment this email was sent/
      // received -- used for both the opening message's sentAt and the
      // ticket's lastMessageAt (the mailbox list's "time received" column),
      // so synced mail shows when it actually arrived, not whenever the sync
      // happened to run.
      const sentAt = date ? new Date(date) : new Date();
      // Files the sender actually attached to this email -- previously
      // skipped entirely (only the text body was ever read out of Gmail's
      // response), which is why nothing a customer attached ever showed up
      // on the synced ticket even though the manual reply/compose
      // attachment feature worked fine. Fetches each part's real bytes via
      // Gmail's attachments.get API (see fetchAttachmentParts below).
      const attachmentsData = await this.fetchAttachmentParts(gmail, m.id, msg.data.payload);

      if (existing) {
        // One-time backfill: tickets synced before the full-body extraction
        // fix above were created with Gmail's truncated ~100-character
        // `snippet` as their *entire* message body, and would otherwise stay
        // stuck that way forever (gmailMessageId already exists, so a normal
        // sync skips them). If the stored body is shorter than what we can
        // now extract, replace it — a real full body is never shorter than
        // the snippet that used to stand in for it.
        const existingMessage = existing.messages[0];
        if (existingMessage && fullBody.length > existingMessage.body.length) {
          await this.prisma.ticketMessage.update({
            where: { id: existingMessage.id },
            data: { body: fullBody },
          });
        }
        // Same backfill idea, for attachments: tickets synced before this
        // fix have a message row with zero TicketAttachment children even
        // when the original email genuinely had files attached, since the
        // old code never read them out of Gmail's payload at all. If we can
        // now see real attachment parts on this message and none are stored
        // yet, add them -- never duplicates (only fires when the stored
        // count is 0), and never removes anything already there.
        if (existingMessage && existingMessage.attachments.length === 0 && attachmentsData.length > 0) {
          await this.prisma.ticketAttachment.createMany({
            data: attachmentsData.map((a) => ({ ...a, messageId: existingMessage.id })),
          });
          await this.prisma.ticket.update({ where: { id: existing.id }, data: { hasAttachment: true } });
        }
        continue;
      }

      await this.prisma.ticket.create({
        data: {
          code: `TK-${Math.floor(10000 + Math.random() * 89999)}`,
          fromName,
          // No fromKind — this badge used to always read "External" next to
          // every synced sender's name in the mailbox row, which was just
          // noise (every Gmail-synced ticket is "external" by definition;
          // the badge told the user nothing they didn't already know from
          // being in their inbox). See TicketsScreen.tsx's `.kind` span.
          subject: subject || '(No subject)',
          preview: preview?.slice(0, 120),
          channel: 'EMAIL',
          folder: TicketFolder.INBOX,
          status: TicketStatus.OPEN,
          priority: 'NORMAL',
          hasAttachment: attachmentsData.length > 0,
          gmailMessageId: m.id,
          emailAccountId: account.id,
          ownerId: userId,
          lastMessageAt: sentAt,
          messages: {
            create: [
              {
                side: 'IN',
                channel: 'EMAIL',
                body: fullBody,
                sentAt,
                attachments: attachmentsData.length ? { create: attachmentsData } : undefined,
              },
            ],
          },
        },
      });
      synced++;
    }

    return { synced, total: messages.length };
  }

  // Gmail's message payload is a MIME tree: a simple message has body.data
  // directly on the top-level payload; a multipart message (the common case
  // for real email — plain text + HTML alternatives, signatures, etc.) has
  // it nested in payload.parts[]. Recurses to find the first text/plain part
  // (falls back to text/html, stripped of tags) rather than relying on
  // Gmail's own truncated `snippet`, so the full message is actually shown.
  private extractMessageBody(payload: any): string {
    if (!payload) return '';

    const decode = (data?: string | null) =>
      data ? Buffer.from(data, 'base64').toString('utf8') : '';

    if (payload.mimeType === 'text/plain' && payload.body?.data) {
      return decode(payload.body.data);
    }

    if (!payload.parts) {
      return payload.body?.data ? decode(payload.body.data) : '';
    }

    // Prefer text/plain over text/html at any level of the MIME tree.
    const findPart = (parts: any[], mimeType: string): any =>
      parts
        .map((p: any) => (p.mimeType === mimeType ? p : p.parts ? findPart(p.parts, mimeType) : null))
        .find((p: any) => p);

    const plainPart = findPart(payload.parts, 'text/plain');
    if (plainPart?.body?.data) return decode(plainPart.body.data);

    const htmlPart = findPart(payload.parts, 'text/html');
    if (htmlPart?.body?.data) {
      return decode(htmlPart.body.data)
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    return '';
  }

  // A file size limit mirroring tickets.controller.ts's ATTACHMENT_LIMITS
  // (10 MB/file) for manually-uploaded attachments -- applied here too so a
  // single unusually large inbound email attachment can't make a sync run
  // balloon in memory/DB size. Larger attachments are simply skipped (the
  // rest of the email -- subject, body, other attachments -- still syncs
  // normally); this only ever *loses* an oversized attachment, never the
  // whole message.
  private static readonly MAX_SYNCED_ATTACHMENT_SIZE = 10 * 1024 * 1024;

  // Walks a Gmail message's MIME tree collecting every part that is a real
  // attachment (has a filename and either inline body.data or an
  // attachmentId pointing at separately-stored bytes), then downloads each
  // one's actual bytes via gmail.users.messages.attachments.get -- Gmail's
  // 'full' format (used by the messages.get call in syncEmails) only
  // returns attachment *metadata* (filename/mimeType/size/attachmentId)
  // inline; the file bytes themselves are deliberately left out of that
  // response and must be fetched with this separate call per attachment.
  private async fetchAttachmentParts(
    gmail: ReturnType<typeof google.gmail>,
    messageId: string,
    payload: any,
  ): Promise<{ filename: string; mimeType: string; size: number; data: Buffer }[]> {
    if (!payload) return [];

    const parts: any[] = [];
    const walk = (p: any) => {
      if (!p) return;
      if (p.filename && (p.body?.attachmentId || p.body?.data)) parts.push(p);
      if (p.parts) p.parts.forEach(walk);
    };
    walk(payload);

    const results: { filename: string; mimeType: string; size: number; data: Buffer }[] = [];
    for (const part of parts) {
      const size: number = part.body?.size ?? 0;
      if (size > EmailService.MAX_SYNCED_ATTACHMENT_SIZE) {
        this.logger.warn(
          `Skipping oversized attachment "${part.filename}" (${size} bytes) on Gmail message ${messageId}`,
        );
        continue;
      }
      try {
        let base64Data: string | null | undefined = part.body?.data;
        // Most real attachments come back with only an attachmentId inline
        // (Gmail stores the bytes separately once a message is reasonably
        // sized) -- fetch them explicitly. A few small inline parts (e.g. a
        // signature image) may already carry body.data directly, in which
        // case no extra call is needed.
        if (!base64Data && part.body?.attachmentId) {
          const att = await gmail.users.messages.attachments.get({
            userId: 'me',
            messageId,
            id: part.body.attachmentId,
          });
          base64Data = att.data.data;
        }
        if (!base64Data) continue;
        // Gmail base64url-encodes attachment bytes (RFC 4648 §5: '-'/'_'
        // instead of '+'/'/', no padding) -- plain base64 decoding would
        // silently corrupt any byte sequence containing those two
        // characters, so the url-safe characters must be normalised first.
        const normalised = base64Data.replace(/-/g, '+').replace(/_/g, '/');
        const buffer = Buffer.from(normalised, 'base64');
        results.push({
          filename: part.filename,
          mimeType: part.mimeType || 'application/octet-stream',
          size: buffer.length,
          data: buffer,
        });
      } catch (err) {
        this.logger.warn(
          `Failed to fetch attachment "${part.filename}" on Gmail message ${messageId}`,
          err as Error,
        );
      }
    }
    return results;
  }

  async listAccounts(userId: string) {
    return this.prisma.emailAccount.findMany({
      where: { userId },
      select: {
        id: true,
        emailAddress: true,
        connectedAt: true,
        updatedAt: true,
      },
    });
  }

  async disconnect(userId: string, accountId: string) {
    const account = await this.prisma.emailAccount.findFirst({
      where: { id: accountId, userId },
    });
    if (!account) throw new NotFoundException('Email account not found');

    await this.prisma.emailAccount.delete({ where: { id: accountId } });
    return { success: true };
  }
}

import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { EmailService } from './email.service';
import { SyncGmailDto } from './dto/sync-gmail.dto';

@ApiTags('email')
@ApiBearerAuth()
@Controller('email')
export class EmailController {
  constructor(
    private emailService: EmailService,
    private config: ConfigService,
  ) {}

  // Turns a frontend-relative path (e.g. "/inbox") into an absolute URL on
  // the frontend's own origin, since res.redirect() here resolves relative
  // paths against *this backend's* origin, not the SPA's — see
  // configuration.ts's `frontendUrl` comment for the full explanation.
  private toFrontendUrl(path: string): string {
    const base = this.config.get<string>('frontendUrl')!;
    return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  }

  // GET, not POST: this has no side effects of its own (it only builds a
  // Google consent URL for the browser to navigate to) and the frontend
  // calls it as a plain fetch before window.location.href-ing the browser
  // there, not as a form submission.
  @Get('connect')
  connect(@CurrentUser() user: AuthenticatedUser, @Query('redirectTo') redirectTo?: string) {
    return this.emailService.getAuthUrl(user.sub, redirectTo);
  }

  // Public: Google redirects the user's browser straight here with no
  // Authorization header at all, so this route can never require a JWT.
  // The user's identity instead travels through the signed `state` param
  // that /email/connect embedded in the original consent URL.
  @Public()
  @Get('callback')
  async callback(@Query('code') code: string, @Query('state') state: string, @Res() res: Response) {
    const { userId, redirectTo } = this.emailService.decodeState(state);
    const target = redirectTo || '/inbox';
    if (!code || !userId) {
      return res.redirect(this.toFrontendUrl(`${target}?error=connect_failed`));
    }
    try {
      await this.emailService.handleCallback(code, userId);
      return res.redirect(this.toFrontendUrl(`${target}?connected=true`));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('OAuth callback error:', error);
      return res.redirect(this.toFrontendUrl(`${target}?error=connect_failed`));
    }
  }

  @Post('sync')
  sync(@CurrentUser() user: AuthenticatedUser, @Query() dto: SyncGmailDto) {
    return this.emailService.syncEmails(user.sub, dto);
  }

  @Get('accounts')
  accounts(@CurrentUser() user: AuthenticatedUser) {
    return this.emailService.listAccounts(user.sub);
  }

  @Delete('disconnect/:id')
  disconnect(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.emailService.disconnect(user.sub, id);
  }
}
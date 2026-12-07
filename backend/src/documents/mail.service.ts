import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendMailWithAttachmentInput {
  to: string;
  subject: string;
  text: string;
  attachmentFilename: string;
  attachmentBuffer: Buffer;
}

// Thin wrapper around nodemailer, driven entirely by the `smtp.*` config keys
// (see config/configuration.ts). Deliberately throws rather than silently
// no-op'ing when SMTP isn't configured, so "Send to customer" in the UI
// fails loudly with a clear error instead of pretending to succeed.
@Injectable()
export class MailService {
  constructor(private config: ConfigService) {}

  private buildTransport() {
    const host = this.config.get<string>('smtp.host');
    if (!host) {
      throw new ServiceUnavailableException(
        'Outbound email is not configured on this server (SMTP_HOST is empty). ' +
          'Set SMTP_HOST/SMTP_USER/SMTP_PASS in backend/.env to enable sending.',
      );
    }
    return nodemailer.createTransport({
      host,
      port: this.config.get<number>('smtp.port'),
      secure: this.config.get<boolean>('smtp.secure'),
      auth: {
        user: this.config.get<string>('smtp.user'),
        pass: this.config.get<string>('smtp.pass'),
      },
    });
  }

  async sendWithAttachment(input: SendMailWithAttachmentInput): Promise<void> {
    const transport = this.buildTransport();
    const fromName = this.config.get<string>('smtp.fromName');
    const fromEmail = this.config.get<string>('smtp.fromEmail');

    await transport.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: input.to,
      subject: input.subject,
      text: input.text,
      attachments: [
        {
          filename: input.attachmentFilename,
          content: input.attachmentBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }
}

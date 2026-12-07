import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';

describe('MailService', () => {
  let service: MailService;
  let configGet: jest.Mock;

  beforeEach(async () => {
    configGet = jest.fn();
    const module: TestingModule = await Test.createTestingModule({
      providers: [MailService, { provide: ConfigService, useValue: { get: configGet } }],
    }).compile();
    service = module.get<MailService>(MailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('throws ServiceUnavailableException when SMTP_HOST is not configured', async () => {
    configGet.mockReturnValue(undefined);
    await expect(
      service.sendWithAttachment({
        to: 'customer@example.com',
        subject: 'Test',
        text: 'Body',
        attachmentFilename: 'doc.pdf',
        attachmentBuffer: Buffer.from('%PDF-'),
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});

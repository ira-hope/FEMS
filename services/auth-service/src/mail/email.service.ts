// Outbound email — SMTP, Ethereal dev, or mock log.
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { SentMessageInfo, Transporter } from 'nodemailer';

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailResult {
  delivered: boolean;
  /** True when the message was not sent to the recipient's real mailbox (mock or dev test inbox). */
  mock: boolean;
  previewUrl?: string;
}

type EmailDeliveryMode = 'smtp' | 'ethereal' | 'mock';

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;
  private mode: EmailDeliveryMode = 'mock';
  private fromAddress: string;
  private initPromise: Promise<void> | null = null;

  constructor(private readonly config: ConfigService) {
    this.fromAddress = this.config.get<string>('SMTP_FROM', 'noreply@fems.local');
  }

  async onModuleInit(): Promise<void> {
    const isProduction = this.config.get<string>('NODE_ENV', 'development') === 'production';

    try {
      await this.ensureInitialized();
    } catch (err) {
      const detail = (err as Error).message;
      this.logger.error(`Email startup failed: ${detail}`);
      if (isProduction) {
        throw err;
      }
      this.initPromise = null;
      return;
    }

    if (this.mode === 'smtp') {
      this.logger.log('SMTP ready for verification emails');
      return;
    }

    if (!isProduction) {
      this.logger.warn(
        'SMTP not configured — using dev email (preview link on register). ' +
          'Add SMTP_USER and SMTP_PASS to services/auth-service/.env for real Gmail delivery.',
      );
    }
  }

  /** True when SMTP host, user, and password are all set in .env */
  isSmtpConfigured(): boolean {
    return Boolean(
      this.config.get<string>('SMTP_HOST')?.trim() &&
        this.config.get<string>('SMTP_USER')?.trim() &&
        this.config.get<string>('SMTP_PASS')?.trim(),
    );
  }

  /** True when mail is sent through configured SMTP (arrives in the recipient's inbox). */
  deliversToRealInbox(): boolean {
    return this.mode === 'smtp';
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.initialize();
    }
    await this.initPromise;
  }

  private async initialize(): Promise<void> {
    const emailMode = this.config.get<string>('EMAIL_MODE', 'auto').toLowerCase();
    const smtpHost = this.config.get<string>('SMTP_HOST')?.trim();
    const nodeEnv = this.config.get<string>('NODE_ENV', 'development');
    const isProduction = nodeEnv === 'production';

    if (emailMode === 'mock') {
      this.mode = 'mock';
      this.logger.warn('EMAIL_MODE=mock — emails are logged only, not delivered');
      return;
    }

    const smtpConfigured = Boolean(smtpHost);
    const wantsSmtp =
      emailMode === 'smtp' || (emailMode === 'auto' && smtpConfigured);

    if (wantsSmtp) {
      if (!smtpHost) {
        const msg = 'SMTP_HOST is required when using SMTP email';
        if (emailMode === 'smtp' || isProduction) {
          throw new Error(msg);
        }
        this.logger.error(msg);
        this.mode = 'mock';
        return;
      }

      const smtpUser = this.config.get<string>('SMTP_USER', '').trim();
      const smtpPass = this.config
        .get<string>('SMTP_PASS', '')
        .trim()
        .replace(/\s/g, '');
      if (!smtpUser || !smtpPass) {
        const msg = 'SMTP_USER and SMTP_PASS are required (use a Gmail App Password)';
        if (isProduction) {
          throw new Error(msg);
        }
        this.logger.warn(`${msg} — falling back to dev email for now`);
        // Fall through to Ethereal / mock below
      } else {

      const port = this.config.get<number>('SMTP_PORT', 587);
      this.fromAddress =
        this.config.get<string>('SMTP_FROM', '').trim() || `"FEMS" <${smtpUser}>`;

      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        requireTLS: port === 587,
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 60_000,
        auth: { user: smtpUser, pass: smtpPass },
      });

      try {
        await this.transporter.verify();
      } catch (err) {
        const detail = (err as Error).message;
        this.logger.error(
          `SMTP login failed for ${smtpUser}@${smtpHost}:${port} — ${detail}. ` +
            'For Gmail use an App Password (not your normal password).',
        );
        throw new Error('SMTP connection failed');
      }

        this.mode = 'smtp';
        this.logger.log(`SMTP ready — verification emails will be sent via ${smtpHost}:${port}`);
        return;
      }
    }

    const devInboxDefault = isProduction ? 'false' : 'true';
    const allowDevInbox =
      this.config.get<string>('EMAIL_ALLOW_DEV_INBOX', devInboxDefault).toLowerCase() !==
      'false';
    const smtpCredsReady = this.isSmtpConfigured();
    const useEthereal =
      !isProduction &&
      allowDevInbox &&
      !smtpCredsReady &&
      (emailMode === 'ethereal' || emailMode === 'auto');

    if (useEthereal) {
      try {
        const account = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: { user: account.user, pass: account.pass },
        });
        this.fromAddress = `"FEMS" <${account.user}>`;
        this.mode = 'ethereal';
        this.logger.log(
          'Ethereal dev inbox enabled (preview URLs only — not delivered to real inboxes)',
        );
        return;
      } catch (err) {
        this.logger.error(`Ethereal setup failed: ${(err as Error).message}`);
      }
    }

    this.mode = 'mock';
    if (isProduction) {
      throw new Error(
        'Email is not configured for production. Set EMAIL_MODE=smtp and SMTP_HOST, SMTP_USER, SMTP_PASS.',
      );
    }
    this.logger.warn(
      'Email mock mode — configure SMTP (EMAIL_MODE=smtp, SMTP_HOST, …) to deliver verification mail',
    );
  }

  // Send mail via configured transporter or mock.
  async send(options: SendEmailOptions): Promise<SendEmailResult> {
    await this.ensureInitialized();

    if (this.mode === 'mock' || !this.transporter) {
      this.logMockEmail(options);
      const link = this.extractLink(options.text, options.html);
      return { delivered: false, mock: true, previewUrl: link ?? undefined };
    }

    try {
      const info = (await this.transporter.sendMail({
        from: this.fromAddress,
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html ?? options.text,
      })) as SentMessageInfo;

      if (this.mode === 'ethereal') {
        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
          this.logger.log(`[EMAIL PREVIEW] ${previewUrl}`);
          return { delivered: true, mock: true, previewUrl };
        }
      }

      return { delivered: true, mock: false };
    } catch (err) {
      this.logger.error(`Email send failed: ${(err as Error).message}`);
      throw err;
    }
  }

  private logMockEmail(options: SendEmailOptions): void {
    const link = this.extractLink(options.text, options.html);
    this.logger.log(`[MOCK EMAIL] To: ${options.to} | Subject: ${options.subject}`);
    if (link) this.logger.log(`[LINK] ${link}`);
  }

  private extractLink(text: string, html?: string): string | null {
    const sources = [text, html ?? ''].join('\n');
    const match = sources.match(/https?:\/\/[^\s"'<>]+/i);
    return match?.[0] ?? null;
  }
}

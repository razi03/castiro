import nodemailer from 'nodemailer';
import logger from '../utils/logger';

export class EmailService {
  private transporter: nodemailer.Transporter | null;
  private readonly smtpConfigured: boolean;

  constructor() {
    this.smtpConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

    if (this.smtpConfigured) {
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    } else {
      this.transporter = null;
      logger.warn(
        'EmailService: EMAIL_USER / EMAIL_PASS not set — verification codes will be logged to the console instead of sent over SMTP.'
      );
    }
  }

  /**
   * Returns true if this email should bypass SMTP and log the OTP to the
   * Node terminal instead. Used so live demos never wait on a real inbox.
   *
   * Triggers on any email whose local part or domain contains "demo"
   * (case-insensitive). Examples that bypass: demo@example.com, razi@demo.com,
   * demo.user@anything.com. A real user like someone@example.com goes through SMTP.
   */
  private isDemoEmail(email: string): boolean {
    return /demo/i.test(email);
  }

  async sendVerificationEmail(email: string, otp: string): Promise<void> {
    // Demo shortcut: log to terminal regardless of SMTP config.
    if (this.isDemoEmail(email)) {
      logger.warn(`📨 [DEV OTP] Verification code for ${email}: ${otp}`);
      return;
    }

    // No SMTP configured at all — fall back to terminal log so signup never breaks.
    if (!this.transporter) {
      logger.warn(`📨 [DEV OTP] Verification code for ${email}: ${otp}`);
      return;
    }

    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'no-reply@yourapp.com',
        to: email,
        subject: 'Verify Your Email Address',
        text: `Your verification code is: ${otp}`,
        html: `
          <p>Your verification code is: <strong>${otp}</strong></p>
          <p>This code will expire in 10 minutes.</p>
        `,
      });

      logger.info(`Verification email sent to ${email}`);
    } catch (error) {
      logger.error(`Failed to send verification email: ${error}`);
      logger.warn(`📨 [DEV OTP fallback] Verification code for ${email}: ${otp}`);
    }
  }
}

export const emailService = new EmailService();

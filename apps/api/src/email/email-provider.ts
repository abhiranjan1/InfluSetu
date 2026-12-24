import * as nodemailer from "nodemailer";

export interface EmailProvider {
  readonly name: string;
  sendPasswordReset(input: { to: string; resetUrl: string }): Promise<{ delivered: boolean; previewUrl?: string }>;
}

/**
 * Zero-cost dev/test mode: logs the email instead of sending it. Mirrors `CreatorDataProvider`'s
 * and `AIProvider`'s mock pattern — not a placeholder stub, it genuinely "delivers" the message
 * (to the server log) so forgot-password can be exercised end-to-end with no SMTP account.
 * `previewUrl` is the reset link itself so a developer (or this session's own E2E tests) can act
 * on it without reading server logs; a real provider never sets this, since leaking a reset link
 * back to the caller would defeat the whole point of emailing it.
 */
export class MockEmailProvider implements EmailProvider {
  readonly name = "mock";

  async sendPasswordReset(input: { to: string; resetUrl: string }): Promise<{ delivered: boolean; previewUrl?: string }> {
    // eslint-disable-next-line no-console
    console.log(`[email:mock] Password reset for ${input.to}: ${input.resetUrl}`);
    return { delivered: true, previewUrl: input.resetUrl };
  }
}

/**
 * Real SMTP delivery via nodemailer, configured by SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/
 * SMTP_FROM — any standard SMTP provider (SES, SendGrid, Postmark, etc.) works since none of
 * them are special-cased here, same honesty-first spirit as the AI/creator-data adapters.
 */
export class SmtpEmailProvider implements EmailProvider {
  readonly name = "smtp";
  private readonly transport: nodemailer.Transporter;
  private readonly from: string;

  constructor() {
    this.from = process.env.SMTP_FROM ?? "no-reply@influsetu.com";
    this.transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }

  async sendPasswordReset(input: { to: string; resetUrl: string }): Promise<{ delivered: boolean }> {
    await this.transport.sendMail({
      from: this.from,
      to: input.to,
      subject: "Reset your InfluSetu password",
      text: `Reset your password: ${input.resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
      html: `<p>Reset your password by clicking the link below. This link expires in 1 hour.</p><p><a href="${input.resetUrl}">${input.resetUrl}</a></p><p>If you didn't request this, ignore this email.</p>`,
    });
    return { delivered: true };
  }
}

/** Picks the provider by EMAIL_PROVIDER_MODE env var ("mock" default | "smtp"). */
export function createEmailProvider(): EmailProvider {
  const mode = process.env.EMAIL_PROVIDER_MODE ?? "mock";
  if (mode === "smtp") return new SmtpEmailProvider();
  return new MockEmailProvider();
}

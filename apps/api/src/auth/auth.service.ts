import { Injectable, ConflictException, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { randomBytes, createHash } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { createEmailProvider } from "../email/email-provider";

const SALT_ROUNDS = 12;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/** Deterministic hash for fast, exact-match DB lookup — unlike bcrypt (random salt per call,
 * can't be looked up by equality), this is fine for a 256-bit random token: it already has far
 * more entropy than any password, so there's nothing for a precomputed table to brute-force. */
function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/** Self-serve signup is open to these two roles; SUPER_ADMIN is provisioned separately (see bootstrapSuperAdmin). */
type SelfServeRole = "AGENCY" | "BRAND" | "INFLUENCER";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string, name?: string, accountType: SelfServeRole = "AGENCY") {
    const existing = await this.prisma.client.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // AGENCY and BRAND accounts are both tenants — each owns a client workspace, so each gets
    // its own Agency row + Subscription (the "Agency" model is really "tenant"; the Brand-flavored
    // dashboard just hides agency-only nav like Billing credits). INFLUENCER accounts are NOT
    // tenants — a creator doesn't own campaigns, they get invited into them by handle — so they
    // get no agencyId at all and are limited to Marketplace + free calculators.
    if (accountType === "INFLUENCER") {
      const user = await this.prisma.client.user.create({
        data: { email, passwordHash, name, role: "INFLUENCER", agencyId: null },
      });
      return this.issueTokens(this.toAuthenticatedUser(user));
    }

    const tenantLabel = accountType === "BRAND" ? "Brand" : "Agency";
    const tenantName = name ? `${name}'s ${tenantLabel}` : `${email.split("@")[0]}'s ${tenantLabel}`;
    const user = await this.prisma.client.$transaction(async (tx: typeof this.prisma.client) => {
      const agency = await tx.agency.create({ data: { name: tenantName } });
      await tx.subscription.create({
        data: { agencyId: agency.id, plan: "FREE", credits: 20 }, // small free credit grant so new signups can try Discovery/AI immediately
      });
      return tx.user.create({
        data: { email, passwordHash, name, role: accountType, agencyId: agency.id },
      });
    });

    return this.issueTokens(this.toAuthenticatedUser(user));
  }

  /**
   * One-time bootstrap for the very first SUPER_ADMIN account — there's no self-serve signup for
   * this role (it isn't tied to a tenant at all). Gated by a shared secret so it can't be hit
   * blind, and refuses once any SUPER_ADMIN already exists so it can't be used to mint extras.
   */
  async bootstrapSuperAdmin(email: string, password: string, secret: string, name?: string) {
    const expected = process.env.ADMIN_BOOTSTRAP_SECRET;
    if (!expected || secret !== expected) {
      throw new ForbiddenException("Invalid or missing bootstrap secret.");
    }
    const alreadyHasAdmin = await this.prisma.client.user.findFirst({ where: { role: "SUPER_ADMIN" } });
    if (alreadyHasAdmin) {
      throw new ForbiddenException("A Super Admin account already exists — ask them to invite you instead.");
    }
    const existing = await this.prisma.client.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await this.prisma.client.user.create({
      data: { email, passwordHash, name, role: "SUPER_ADMIN", agencyId: null },
    });
    return this.issueTokens(this.toAuthenticatedUser(user));
  }

  async validateCredentials(email: string, password: string): Promise<AuthenticatedUser | null> {
    const user = await this.prisma.client.user.findUnique({ where: { email } });
    if (!user?.passwordHash) {
      return null;
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    return matches ? this.toAuthenticatedUser(user) : null;
  }

  async findOrCreateFromGoogle(input: { email: string; googleId: string; name?: string }) {
    const user = await this.prisma.client.user.upsert({
      where: { email: input.email },
      update: { googleId: input.googleId },
      create: { email: input.email, googleId: input.googleId, name: input.name, role: "AGENCY" },
    });
    return this.toAuthenticatedUser(user);
  }

  /**
   * Always returns the same generic response whether or not the email exists, so this endpoint
   * can't be used to enumerate registered accounts. If the account exists and has a password
   * (not a Google-only account), issues a one-hour reset token and "sends" it via EmailProvider.
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const genericResponse = { message: "If an account with that email exists, a reset link has been sent." };
    const user = await this.prisma.client.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      // No account, or a Google-only account with no password to reset — same response either way.
      return genericResponse;
    }

    const rawToken = randomBytes(32).toString("hex");
    await this.prisma.client.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashResetToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const webUrl = process.env.WEB_URL ?? "http://localhost:3000";
    const resetUrl = `${webUrl}/reset-password?token=${rawToken}`;
    const email_ = createEmailProvider();
    await email_.sendPasswordReset({ to: user.email, resetUrl });

    return genericResponse;
  }

  /**
   * Validates the token (exists, unexpired, unused), updates the password, and marks the token
   * used so it can't be replayed even within its expiry window.
   */
  async resetPassword(rawToken: string, newPassword: string): Promise<{ message: string }> {
    const tokenHash = hashResetToken(rawToken);
    const record = await this.prisma.client.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedException("This reset link is invalid or has expired. Request a new one.");
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.prisma.client.$transaction([
      this.prisma.client.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      this.prisma.client.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);

    return { message: "Password updated — you can now log in with your new password." };
  }

  issueTokens(user: AuthenticatedUser) {
    const payload = { sub: user.id, email: user.email, role: user.role, agencyId: user.agencyId };
    const accessToken = this.jwt.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET ?? "change-me",
      expiresIn: process.env.JWT_ACCESS_TTL ?? "15m",
    });
    const refreshToken = this.jwt.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET ?? "change-me-too",
      expiresIn: process.env.JWT_REFRESH_TTL ?? "30d",
    });
    return { accessToken, refreshToken, user };
  }

  async refresh(refreshToken: string) {
    const payload = this.jwt.verify(refreshToken, { secret: process.env.JWT_REFRESH_SECRET ?? "change-me-too" });
    // Re-read the user instead of trusting the JWT's claims wholesale: a refresh token is valid
    // for up to JWT_REFRESH_TTL (30 days by default), and without this check a role change, a
    // reassigned agency, or an account that was deleted in the meantime would still mint a fresh
    // access token carrying the OLD, stale claims for the rest of that window.
    const user = await this.prisma.client.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException("This account no longer exists.");
    }
    return this.issueTokens(this.toAuthenticatedUser(user));
  }

  private toAuthenticatedUser(user: { id: string; email: string; role: string; agencyId: string | null }): AuthenticatedUser {
    return { id: user.id, email: user.email, role: user.role as AuthenticatedUser["role"], agencyId: user.agencyId };
  }
}

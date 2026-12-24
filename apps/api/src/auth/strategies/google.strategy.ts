import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, type VerifyCallback } from "passport-google-oauth20";
import { AuthService } from "../auth.service";

/**
 * Stubbed until real GOOGLE_CLIENT_ID/SECRET are provisioned (see .env.example and
 * API_INTEGRATIONS.md). Registered conditionally in AuthModule so a missing config
 * doesn't crash the app in local dev.
 */
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor(private readonly authService: AuthService) {
    // `||` (not `??`) on purpose: many .env templates and hosting platforms set an unconfigured
    // optional secret to an empty string rather than omitting it entirely, and passport-oauth2's
    // Strategy constructor throws synchronously (crashing the whole app at boot) on a falsy
    // clientID/clientSecret — `??` only guards against null/undefined, not "".
    super({
      clientID: process.env.GOOGLE_CLIENT_ID || "not-configured",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "not-configured",
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:3001/auth/google/callback",
      scope: ["email", "profile"],
    });
  }

  async validate(_accessToken: string, _refreshToken: string, profile: any, done: VerifyCallback) {
    const email = profile.emails?.[0]?.value;
    const googleId = profile.id;
    const name = profile.displayName;
    const user = await this.authService.findOrCreateFromGoogle({ email, googleId, name });
    done(null, user);
  }
}

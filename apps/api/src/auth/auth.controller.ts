import { Body, Controller, Post, UseGuards, Req, Res, Get } from "@nestjs/common";
import type { Response } from "express";
import { AuthGuard } from "@nestjs/passport";
import { Throttle } from "@nestjs/throttler";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { BootstrapAdminDto } from "./dto/bootstrap-admin.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, dto.password, dto.name, dto.accountType);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("bootstrap-super-admin")
  bootstrapSuperAdmin(@Body() dto: BootstrapAdminDto) {
    return this.authService.bootstrapSuperAdmin(dto.email, dto.password, dto.secret, dto.name);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseGuards(AuthGuard("local"))
  @Post("login")
  login(@Req() req: any, @Body() _dto: LoginDto) {
    // LocalStrategy has already validated credentials and attached the user to the request.
    return this.authService.issueTokens(req.user);
  }

  @Post("refresh")
  refresh(@Body("refreshToken") refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("forgot-password")
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("reset-password")
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @Get("google")
  @UseGuards(AuthGuard("google"))
  googleAuth() {
    // Redirects to Google; handled by passport-google-oauth20.
  }

  @Get("google/callback")
  @UseGuards(AuthGuard("google"))
  googleAuthCallback(@Req() req: any, @Res() res: Response) {
    // This is a full-page browser redirect from Google, not an XHR — returning JSON here would
    // just render as plain text in the browser with nothing to catch it. Instead, hand the
    // tokens to a dedicated frontend route that stores them and forwards to the right dashboard.
    // (Tokens travel as URL query params for simplicity; the frontend page immediately scrubs
    // them from browser history via router.replace once read, same tradeoff most OAuth-via-
    // redirect demos make without a server-side session store in front of them.)
    const tokens = this.authService.issueTokens(req.user);
    const webUrl = process.env.WEB_URL ?? "http://localhost:3000";
    const params = new URLSearchParams({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      id: tokens.user.id,
      email: tokens.user.email,
      role: tokens.user.role,
      agencyId: tokens.user.agencyId ?? "",
    });
    res.redirect(`${webUrl}/auth/google/callback?${params.toString()}`);
  }
}

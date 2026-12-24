import { Body, Controller, Get, Headers, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { BillingService } from "./billing.service";
import { CreateTopupOrderDto } from "./dto/create-topup-order.dto";

interface RequestWithRawBody extends Request {
  rawBody?: Buffer;
}

@Controller("billing")
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post("topup")
  @UseGuards(JwtAuthGuard)
  createTopupOrder(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTopupOrderDto) {
    return this.billingService.createTopupOrder(user, dto);
  }

  @Get("usage")
  @UseGuards(JwtAuthGuard)
  getUsage(@CurrentUser() user: AuthenticatedUser) {
    return this.billingService.getUsage(user);
  }

  // Intentionally NOT behind JwtAuthGuard — Razorpay calls this server-to-server. Trust is
  // established by the HMAC signature in billingService.handleWebhook, not a JWT.
  @Post("webhooks/razorpay")
  handleRazorpayWebhook(@Req() req: RequestWithRawBody, @Headers("x-razorpay-signature") signature: string) {
    const rawBody = req.rawBody?.toString("utf8") ?? "";
    return this.billingService.handleWebhook(rawBody, signature);
  }
}

import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../common/types/authenticated-user";
import { RazorpayClient } from "./razorpay.client";
import type { CreateTopupOrderDto } from "./dto/create-topup-order.dto";

/** 1 credit = ₹1 topped up. Kept as a single named constant so the conversion rate is one edit, not a search-and-replace. */
const CREDITS_PER_RUPEE = 1;

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private readonly razorpay = new RazorpayClient();

  constructor(private readonly prisma: PrismaService) {}

  async createTopupOrder(user: AuthenticatedUser, dto: CreateTopupOrderDto) {
    if (!user.agencyId) throw new BadRequestException("Only agency accounts can purchase credits.");

    const amountInPaise = dto.amountInRupees * 100;
    const creditsGranted = dto.amountInRupees * CREDITS_PER_RUPEE;

    const order = await this.razorpay.createOrder({
      amountInPaise,
      currency: "INR",
      receipt: `topup_${user.agencyId}_${Date.now()}`,
      notes: { agencyId: user.agencyId },
    });

    const paymentOrder = await this.prisma.client.paymentOrder.create({
      data: {
        agencyId: user.agencyId,
        razorpayOrderId: order.id,
        amountInPaise,
        currency: "INR",
        purpose: "TOPUP",
        creditsGranted,
      },
    });

    return {
      paymentOrderId: paymentOrder.id,
      razorpayOrderId: order.id,
      amountInPaise,
      currency: "INR",
      // The Checkout widget needs the public key id, never the secret.
      razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
    };
  }

  /**
   * Processes a Razorpay webhook. The caller (controller) must pass the exact raw body string
   * used to compute `signatureHeader` — re-serialized JSON will not match the signature.
   * Idempotent: replays of the same event (Razorpay retries on timeout) are safely ignored
   * once the order is already marked PAID.
   */
  async handleWebhook(rawBody: string, signatureHeader: string) {
    if (!this.razorpay.verifyWebhookSignature(rawBody, signatureHeader)) {
      throw new BadRequestException("Invalid webhook signature.");
    }

    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: { payment?: { entity?: { id: string; order_id: string } } };
    };

    if (payload.event !== "payment.captured") {
      this.logger.log(`Ignoring unhandled Razorpay event: ${payload.event}`);
      return { handled: false };
    }

    const entity = payload.payload?.payment?.entity;
    if (!entity?.order_id) {
      throw new BadRequestException("Webhook payload missing payment entity.");
    }

    const order = await this.prisma.client.paymentOrder.findUnique({ where: { razorpayOrderId: entity.order_id } });
    if (!order) throw new NotFoundException(`No PaymentOrder found for Razorpay order ${entity.order_id}.`);

    if (order.status === "PAID") {
      return { handled: true, idempotent: true }; // already processed — webhook retry
    }

    await this.prisma.client.$transaction([
      this.prisma.client.paymentOrder.update({
        where: { id: order.id },
        data: { status: "PAID", razorpayPaymentId: entity.id },
      }),
      this.prisma.client.creditTransaction.create({
        data: {
          agencyId: order.agencyId,
          amount: order.creditsGranted,
          reason: "TOPUP",
          metadata: JSON.stringify({ paymentOrderId: order.id }),
        },
      }),
      this.prisma.client.subscription.upsert({
        where: { agencyId: order.agencyId },
        create: { agencyId: order.agencyId, credits: order.creditsGranted },
        update: { credits: { increment: order.creditsGranted } },
      }),
    ]);

    return { handled: true, idempotent: false };
  }

  async getUsage(user: AuthenticatedUser) {
    if (!user.agencyId) throw new BadRequestException("Only agency accounts have billing usage.");

    const [subscription, recentTransactions] = await Promise.all([
      this.prisma.client.subscription.findUnique({ where: { agencyId: user.agencyId } }),
      this.prisma.client.creditTransaction.findMany({
        where: { agencyId: user.agencyId },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

    return {
      plan: subscription?.plan ?? "FREE",
      credits: subscription?.credits ?? 0,
      recentTransactions,
    };
  }

  /**
   * Debits credits for a metered action (AI agent run, premium lookup, etc). Throws if the
   * agency doesn't have enough balance — callers must catch this and surface a clear
   * "top up your credits" message rather than silently letting the action proceed for free.
   *
   * The balance check and the decrement must be one atomic operation: a plain
   * findUnique-then-update (the previous implementation) reads the balance, then writes a
   * decrement in a separate statement, so two concurrent spends for the same agency can both
   * read the same starting balance, both pass the check, and both apply — overdrawing the
   * account into negative credits. updateMany's WHERE clause is evaluated by Postgres as part
   * of the same statement as the decrement, so only one of two racing calls can match
   * `credits: { gte: amount }` once the other has already applied its decrement; the loser's
   * updateMany matches zero rows instead of corrupting the balance.
   */
  async spendCredits(agencyId: string, amount: number, reason: string, metadata?: Record<string, unknown>) {
    // The interactive-callback form (not the array form) is required here: we need to inspect
    // `result.count` and conditionally throw to roll back the ledger insert below, which the
    // array form can't do — its queries all run and commit together with no chance to react to
    // an earlier one's result before the rest execute.
    // `tx` is typed `any`: this sandbox can't run `prisma generate` (no network access to
    // Prisma's binary host), so `@prisma/client`'s generated types — including the interactive
    // transaction callback's parameter type — don't exist here. Once the user runs
    // `prisma generate` on their own machine this still compiles fine; it just won't get
    // autocomplete on `tx` until the generated types are regenerated and this is annotated
    // properly (or simply left as `any`, consistent with `reason: reason as any` below).
    await this.prisma.client.$transaction(async (tx: any) => {
      const result = await tx.subscription.updateMany({
        where: { agencyId, credits: { gte: amount } },
        data: { credits: { decrement: amount } },
      });

      if (result.count === 0) {
        const subscription = await tx.subscription.findUnique({ where: { agencyId } });
        const currentCredits = subscription?.credits ?? 0;
        throw new BadRequestException(`Insufficient credits: have ${currentCredits}, need ${amount}. Please top up.`);
      }

      await tx.creditTransaction.create({
        data: {
          agencyId,
          amount: -amount,
          reason: reason as any,
          metadata: metadata ? JSON.stringify(metadata) : undefined,
        },
      });
    });
  }
}

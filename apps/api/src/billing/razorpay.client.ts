import { createHmac, timingSafeEqual } from "node:crypto";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

/**
 * Thin wrapper over the Razorpay Orders REST API (no SDK dependency, just fetch + basic auth)
 * so order creation and signature verification live in one place. See docs/API_INTEGRATIONS.md.
 */
export class RazorpayClient {
  constructor(
    private readonly keyId = process.env.RAZORPAY_KEY_ID ?? "",
    private readonly keySecret = process.env.RAZORPAY_KEY_SECRET ?? "",
    private readonly webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  ) {}

  private assertConfigured() {
    if (!this.keyId || !this.keySecret) {
      throw new Error("RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured. See .env.example.");
    }
  }

  async createOrder(params: { amountInPaise: number; currency: string; receipt: string; notes?: Record<string, string> }) {
    this.assertConfigured();
    const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");

    const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: params.amountInPaise,
        currency: params.currency,
        receipt: params.receipt,
        notes: params.notes ?? {},
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Razorpay order creation failed (${res.status}): ${body}`);
    }

    return (await res.json()) as { id: string; amount: number; currency: string; status: string };
  }

  /**
   * Verifies the `X-Razorpay-Signature` header against the raw webhook body using HMAC-SHA256,
   * per Razorpay's webhook docs. NEVER process a webhook payload without this check passing —
   * an unverified webhook is an open door to free-credit fraud.
   */
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    if (!this.webhookSecret || !signatureHeader) return false;
    const expected = createHmac("sha256", this.webhookSecret).update(rawBody).digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(signatureHeader, "utf8");
    if (expectedBuf.length !== actualBuf.length) return false;
    return timingSafeEqual(expectedBuf, actualBuf);
  }

  /** Verifies the signature returned by Checkout after a successful payment (order/payment/signature triplet). */
  verifyPaymentSignature(params: { orderId: string; paymentId: string; signature: string }): boolean {
    if (!this.keySecret) return false;
    const payload = `${params.orderId}|${params.paymentId}`;
    const expected = createHmac("sha256", this.keySecret).update(payload).digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(params.signature, "utf8");
    if (expectedBuf.length !== actualBuf.length) return false;
    return timingSafeEqual(expectedBuf, actualBuf);
  }
}

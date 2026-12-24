import { createHmac } from "node:crypto";
import { RazorpayClient } from "./razorpay.client";

describe("RazorpayClient signature verification", () => {
  const webhookSecret = "test-webhook-secret";
  const keySecret = "test-key-secret";
  const client = new RazorpayClient("test-key-id", keySecret, webhookSecret);

  describe("verifyWebhookSignature", () => {
    it("accepts a correctly signed body", () => {
      const body = JSON.stringify({ event: "payment.captured" });
      const signature = createHmac("sha256", webhookSecret).update(body).digest("hex");
      expect(client.verifyWebhookSignature(body, signature)).toBe(true);
    });

    it("rejects a tampered body", () => {
      const body = JSON.stringify({ event: "payment.captured" });
      const signature = createHmac("sha256", webhookSecret).update(body).digest("hex");
      const tamperedBody = JSON.stringify({ event: "payment.captured", amount: 999999 });
      expect(client.verifyWebhookSignature(tamperedBody, signature)).toBe(false);
    });

    it("rejects a missing signature", () => {
      expect(client.verifyWebhookSignature("{}", "")).toBe(false);
    });

    it("rejects a signature signed with the wrong secret", () => {
      const body = JSON.stringify({ event: "payment.captured" });
      const wrongSignature = createHmac("sha256", "wrong-secret").update(body).digest("hex");
      expect(client.verifyWebhookSignature(body, wrongSignature)).toBe(false);
    });
  });

  describe("verifyPaymentSignature", () => {
    it("accepts a correctly signed order/payment pair", () => {
      const orderId = "order_abc123";
      const paymentId = "pay_xyz789";
      const signature = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
      expect(client.verifyPaymentSignature({ orderId, paymentId, signature })).toBe(true);
    });

    it("rejects a mismatched payment id", () => {
      const orderId = "order_abc123";
      const signature = createHmac("sha256", keySecret).update(`${orderId}|pay_xyz789`).digest("hex");
      expect(client.verifyPaymentSignature({ orderId, paymentId: "pay_other", signature })).toBe(false);
    });
  });
});

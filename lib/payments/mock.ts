import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { CallbackResult, CheckoutOrder, PaymentProvider } from "./provider";

/**
 * Development-only provider. Renders our own "payment page" (/pay/mock/[orderId])
 * whose Pay / Decline links carry an HMAC-signed result, mimicking a hosted provider callback.
 */

function secret() {
  const s = process.env.PAYMENT_MOCK_SECRET;
  if (!s || s.length < 16) throw new Error("PAYMENT_MOCK_SECRET is missing or too short");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

function payload(orderId: string, txnId: string, amount: string, result: string) {
  return `${orderId}|${txnId}|${amount}|${result}`;
}

export function mockCallbackUrl(orderId: string, amount: number, result: "success" | "fail") {
  const txnId = `mock_${randomUUID()}`;
  const amt = amount.toFixed(2);
  const sig = sign(payload(orderId, txnId, amt, result));
  const qs = new URLSearchParams({ order: orderId, txn: txnId, amount: amt, result, sig });
  return `/api/payments/mock/callback?${qs}`;
}

export const mockProvider: PaymentProvider = {
  name: "mock",

  async createCheckout(order: CheckoutOrder) {
    return `/pay/mock/${order.id}`;
  },

  async verifyCallback(params: URLSearchParams): Promise<CallbackResult | null> {
    const orderId = params.get("order") ?? "";
    const txnId = params.get("txn") ?? "";
    const amount = params.get("amount") ?? "";
    const result = params.get("result") ?? "";
    const sig = params.get("sig") ?? "";
    if (!orderId || !txnId || !amount || !["success", "fail"].includes(result) || !/^[0-9a-f]{64}$/.test(sig)) return null;

    const expected = Buffer.from(sign(payload(orderId, txnId, amount, result)), "hex");
    const given = Buffer.from(sig, "hex");
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

    return { orderId, txnId, amount: Number(amount), success: result === "success", raw: { provider: "mock", result } };
  },
};

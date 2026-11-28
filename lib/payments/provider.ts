import "server-only";
import { mockProvider } from "./mock";

export interface CheckoutOrder {
  id: string;
  orderNumber: number;
  amount: number;
  installments: number;
}

export interface CallbackResult {
  orderId: string;
  txnId: string;
  amount: number;
  success: boolean;
  raw: Record<string, unknown>;
}

/**
 * A payment provider hosts the card form (no card data touches our server)
 * and calls us back with a verifiable result.
 * To go live, implement this interface for Tranzila / CardCom / Grow and switch `getPaymentProvider`.
 */
export interface PaymentProvider {
  name: string;
  createCheckout(order: CheckoutOrder): Promise<string>; // URL to redirect the customer to
  verifyCallback(params: URLSearchParams): Promise<CallbackResult | null>; // null = invalid/forged
}

export function getPaymentProvider(): PaymentProvider {
  return mockProvider;
}

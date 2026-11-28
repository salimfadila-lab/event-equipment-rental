import { NextResponse, type NextRequest } from "next/server";
import { getPaymentProvider } from "@/lib/payments/provider";
import { createServiceClient } from "@/lib/supabase/server";
import { readCart, writeCart } from "@/lib/cart";
import { sendOrderConfirmation } from "@/lib/email";

/**
 * Provider callback. The order becomes confirmed only after the provider's
 * signed result is verified and confirm_payment() succeeds in the database.
 */
export async function GET(req: NextRequest) {
  const provider = getPaymentProvider();
  const result = await provider.verifyCallback(req.nextUrl.searchParams);
  const base = req.nextUrl.origin;
  if (!result) return NextResponse.redirect(`${base}/checkout/failed?reason=invalid`);

  const db = createServiceClient();

  if (!result.success) {
    await db.rpc("fail_payment", {
      p_order_id: result.orderId,
      p_provider: provider.name,
      p_txn_id: result.txnId,
      p_raw: result.raw,
    });
    return NextResponse.redirect(`${base}/checkout/failed?order=${result.orderId}`);
  }

  const { data: confirmed, error } = await db.rpc("confirm_payment", {
    p_order_id: result.orderId,
    p_provider: provider.name,
    p_txn_id: result.txnId,
    p_amount: result.amount,
    p_raw: result.raw,
  });

  if (error || !confirmed) {
    const reason = error?.message.includes("AMOUNT_MISMATCH") ? "amount" : "stock";
    return NextResponse.redirect(`${base}/checkout/failed?order=${result.orderId}&reason=${reason}`);
  }

  // order is paid: empty the cart (keep the dates) and send confirmation email
  const cart = await readCart();
  await writeCart({ ...cart, items: [] });
  await sendOrderConfirmation(result.orderId).catch((e) => console.error("confirmation email failed", e));

  return NextResponse.redirect(`${base}/checkout/success?order=${result.orderId}`);
}

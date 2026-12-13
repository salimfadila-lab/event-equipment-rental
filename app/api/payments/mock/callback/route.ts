import { NextResponse, type NextRequest } from "next/server";
import { getPaymentProvider } from "@/lib/payments/provider";
import { sql } from "@/lib/db";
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

  // Payment state changes run server-side as the database owner (formerly the Supabase service role).
  if (!result.success) {
    await sql("select fail_payment($1, $2, $3, $4)", [result.orderId, provider.name, result.txnId, JSON.stringify(result.raw)]);
    return NextResponse.redirect(`${base}/checkout/failed?order=${result.orderId}`);
  }

  let confirmed = false;
  let error: Error | null = null;
  try {
    const [row] = await sql<{ ok: boolean }>("select confirm_payment($1, $2, $3, $4, $5) as ok", [
      result.orderId,
      provider.name,
      result.txnId,
      result.amount,
      JSON.stringify(result.raw),
    ]);
    confirmed = Boolean(row?.ok);
  } catch (e) {
    error = e as Error;
  }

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

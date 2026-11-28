import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { OrderSummary } from "@/components/OrderSummary";
import { RentalStrip } from "@/components/RentalStrip";
import { PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getSetting, quoteCart } from "@/lib/catalog";

export default async function CheckoutPage() {
  const cart = await readCart();
  const quote = await quoteCart(cart);
  if (!quote.lines.length || quote.days === null) redirect("/cart");

  const [maxInstallments, policy] = await Promise.all([
    getSetting<number>("max_installments", 12),
    getSetting<string>("cancellation_policy", ""),
  ]);

  return (
    <main className="pb-28">
      <PageHeader title="השלמת הזמנה" back="/cart" />
      <RentalStrip start={cart.start} end={cart.end} returnTo="/checkout" />
      <div className="space-y-5 p-4">
        {!quote.allAvailable && (
          <p className="rounded-lg bg-err-soft px-3 py-2 text-sm text-err">
            חלק מהפריטים אינם זמינים בכמות שבחרתם. <Link href="/cart" className="underline">חזרה לסל</Link>
          </p>
        )}
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">סיכום ההזמנה</h2>
          <OrderSummary
            days={quote.days}
            total={quote.total}
            lines={quote.lines.map((l) => ({
              key: l.variantId,
              name: l.name,
              variant: l.variant,
              qty: l.qty,
              dailyPrice: l.dailyPrice,
              days: quote.days!,
              lineTotal: l.lineTotal,
            }))}
          />
        </section>
        <CheckoutForm idempotencyKey={randomUUID()} total={quote.total} maxInstallments={Number(maxInstallments)} policy={policy} />
      </div>
    </main>
  );
}

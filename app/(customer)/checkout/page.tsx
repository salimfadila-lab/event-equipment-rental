import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { FlowSteps } from "@/components/FlowSteps";
import { OrderSummary } from "@/components/OrderSummary";
import { RentalStrip } from "@/components/RentalStrip";
import { Alert, Container, PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { getSetting, quoteCart } from "@/lib/catalog";

export const metadata = { title: "השלמת הזמנה" };

export default async function CheckoutPage() {
  const cart = await readCart();
  const quote = await quoteCart(cart);
  if (!quote.lines.length || quote.days === null) redirect("/cart");

  const [maxInstallments, policy] = await Promise.all([
    getSetting<number>("max_installments", 12),
    getSetting<string>("cancellation_policy", ""),
  ]);

  const summary = (
    <div className="space-y-3">
      <RentalStrip start={cart.start} end={cart.end} returnTo="/checkout" />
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
    </div>
  );

  return (
    <main>
      <PageHeader title="השלמת הזמנה" back="/cart" />
      <Container className="space-y-5 py-5 pb-28 lg:pb-5">
        <FlowSteps current={3} />
        {!quote.allAvailable && (
          <Alert tone="error">
            חלק מהפריטים אינם זמינים בכמות שבחרתם.{" "}
            <Link href="/cart" className="font-semibold underline">
              חזרה לסל
            </Link>
          </Alert>
        )}
        <CheckoutForm idempotencyKey={randomUUID()} total={quote.total} maxInstallments={Number(maxInstallments)} policy={policy} summary={summary} />
      </Container>
    </main>
  );
}

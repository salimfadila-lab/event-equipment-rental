import Link from "next/link";
import { CartLine } from "@/components/CartLine";
import { ArrowLeft } from "@/components/icons";
import { RentalStrip } from "@/components/RentalStrip";
import { EmptyState, PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { quoteCart } from "@/lib/catalog";
import { formatILS } from "@/lib/pricing";

export default async function CartPage() {
  const cart = await readCart();
  const quote = await quoteCart(cart);
  const canCheckout = quote.lines.length > 0 && quote.days !== null && quote.allAvailable;

  return (
    <main>
      <PageHeader title="סל ההזמנה" />
      <RentalStrip start={cart.start} end={cart.end} returnTo="/cart" />

      {quote.lines.length === 0 ? (
        <EmptyState
          title="הסל ריק"
          text="בחרו ציוד מהקטלוג כדי להתחיל הזמנה"
          action={
            <Link href="/catalog" className="btn-gold">
              לקטלוג
            </Link>
          }
        />
      ) : (
        <>
          <ul className="space-y-3 p-4">
            {quote.lines.map((l) => (
              <CartLine key={l.variantId} line={l} days={quote.days} />
            ))}
          </ul>
          <div className="px-4">
            <Link href="/catalog" className="btn-ghost w-full">
              הוספת מוצרים נוספים
            </Link>
          </div>

          <div className="fixed inset-x-0 bottom-14 z-20 border-t border-line/60 bg-surface/95 px-4 py-3 backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center gap-3">
              <div className="flex-1">
                <p className="text-xs text-muted">
                  {quote.days ? `סה״כ ל-${quote.days} ימים · כולל הובלה ואיסוף` : "בחרו תאריכים לחישוב מחיר"}
                </p>
                <p className="text-xl font-bold">{quote.days ? formatILS(quote.total) : "—"}</p>
              </div>
              {canCheckout ? (
                <Link href="/checkout" className="btn-gold">
                  להמשך הזמנה <ArrowLeft />
                </Link>
              ) : (
                <span className="btn-gold pointer-events-none opacity-50">
                  {quote.days === null ? "חסרים תאריכים" : "יש לעדכן כמויות"}
                </span>
              )}
            </div>
          </div>
          <div className="h-24" />
        </>
      )}
    </main>
  );
}

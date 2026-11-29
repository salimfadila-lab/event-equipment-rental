import Link from "next/link";
import { CartLine } from "@/components/CartLine";
import { FlowSteps } from "@/components/FlowSteps";
import { ArrowLeft, BagIcon, TruckIcon } from "@/components/icons";
import { RentalStrip } from "@/components/RentalStrip";
import { Alert, Container, EmptyState, PageHeader } from "@/components/ui";
import { readCart } from "@/lib/cart";
import { quoteCart } from "@/lib/catalog";
import { formatILS } from "@/lib/pricing";

export const metadata = { title: "סל ההזמנה" };

export default async function CartPage() {
  const cart = await readCart();
  const quote = await quoteCart(cart);
  const canCheckout = quote.lines.length > 0 && quote.days !== null && quote.allAvailable;
  const blocker = quote.days === null ? "חסרים תאריכים" : !quote.allAvailable ? "יש לעדכן כמויות" : null;
  const units = quote.lines.reduce((s, l) => s + l.qty, 0);

  const cta = canCheckout ? (
    <Link href="/checkout" className="btn-brand w-full text-base">
      להמשך הזמנה <ArrowLeft />
    </Link>
  ) : (
    <span className="btn-brand pointer-events-none w-full opacity-50" aria-disabled>
      {blocker}
    </span>
  );

  return (
    <main>
      <PageHeader title="סל ההזמנה" subtitle={quote.lines.length ? `${quote.lines.length} פריטים · ${units} יחידות` : undefined} />

      {quote.lines.length === 0 ? (
        <EmptyState
          icon={<BagIcon className="h-8 w-8" />}
          title="הסל עדיין ריק"
          text="בחרו ציוד מהקטלוג — המחיר והזמינות יחושבו לפי תאריכי האירוע"
          action={
            <Link href="/catalog" className="btn-brand">
              לקטלוג הציוד <ArrowLeft />
            </Link>
          }
        />
      ) : (
        <Container className="space-y-5 py-5">
          <FlowSteps current={2} />
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <RentalStrip start={cart.start} end={cart.end} returnTo="/cart" />
              {!quote.allAvailable && <Alert tone="error">חלק מהפריטים אינם זמינים בכמות שבחרתם לתאריכים אלו. עדכנו את הכמות או שנו תאריכים.</Alert>}
              <ul className="space-y-3">
                {quote.lines.map((l) => (
                  <CartLine key={l.variantId} line={l} days={quote.days} />
                ))}
              </ul>
              <Link href="/catalog" className="btn-ghost w-full">
                + הוספת ציוד נוסף
              </Link>
            </div>

            {/* desktop summary */}
            <aside className="hidden lg:block">
              <div className="card sticky top-36 space-y-4 p-5">
                <h2 className="font-display text-xl font-bold">סיכום</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">ימי השכרה</dt>
                    <dd>{quote.days ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">הובלה ואיסוף</dt>
                    <dd className="text-ok">כלול</dd>
                  </div>
                </dl>
                <div className="brand-rule" />
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold">סה״כ</span>
                  <span className="font-display text-3xl font-bold">{quote.days ? formatILS(quote.total) : "—"}</span>
                </div>
                <p className="-mt-2 text-xs text-muted">כולל מע״מ</p>
                {cta}
                <p className="flex items-center gap-2 text-xs text-muted">
                  <TruckIcon className="h-4 w-4 text-brand" /> המלאי נשמר עבורכם בשלב התשלום
                </p>
              </div>
            </aside>
          </div>

          {/* mobile sticky total */}
          <div className="h-20 lg:hidden" />
          <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line/70 bg-surface/95 px-4 py-3 shadow-[0_-6px_24px_rgba(35,20,23,0.08)] backdrop-blur md:bottom-0 lg:hidden">
            <div className="mx-auto flex max-w-6xl items-center gap-3">
              <div className="shrink-0">
                <p className="text-xs text-muted">{quote.days ? `סה״כ ל-${quote.days} ימים` : "בחרו תאריכים"}</p>
                <p className="text-xl font-bold">{quote.days ? formatILS(quote.total) : "—"}</p>
              </div>
              <div className="flex-1">{cta}</div>
            </div>
          </div>
        </Container>
      )}
    </main>
  );
}

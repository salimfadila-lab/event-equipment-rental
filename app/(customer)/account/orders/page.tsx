import Link from "next/link";
import { DemoAccountNotice } from "@/components/DemoAccountNotice";
import { ArrowLeft, CalendarIcon, ReceiptIcon } from "@/components/icons";
import { Container, EmptyState, OrderStatusChip, PageHeader, PaymentStatusChip } from "@/components/ui";
import { isDemo } from "@/lib/catalog";
import { formatDateHe, formatILS, todayIso } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/server";
import type { Order } from "@/lib/types";

export const metadata = { title: "ההזמנות שלי" };

function OrderCard({ o }: { o: Order }) {
  return (
    <Link href={`/account/orders/${o.id}`} className="card card-hover block p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold">הזמנה #{o.order_number}</span>
        <OrderStatusChip status={o.order_status} />
      </div>
      <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
        <CalendarIcon className="h-4 w-4 text-brand" />
        {formatDateHe(o.start_date)} – {formatDateHe(o.end_date)}
        <span className="text-muted">· {o.city}</span>
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3">
        <span className="flex items-center gap-2">
          <b>{formatILS(Number(o.total))}</b>
          <PaymentStatusChip status={o.payment_status} />
        </span>
        <span className="flex items-center gap-1 text-sm text-brand-deep">
          לפרטים <ArrowLeft className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

export default async function MyOrdersPage() {
  if (isDemo()) {
    return (
      <main>
        <PageHeader title="ההזמנות שלי" />
        <DemoAccountNotice />
      </main>
    );
  }
  const supabase = await createClient();
  const user = await getUser();
  const { data } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", user!.id)
    .or("payment_status.eq.paid,order_status.neq.pending_payment")
    .order("start_date", { ascending: false });
  const orders = (data ?? []) as Order[];
  const today = todayIso();
  const upcoming = orders.filter((o) => o.end_date >= today && o.order_status !== "cancelled" && o.order_status !== "completed");
  const past = orders.filter((o) => !upcoming.includes(o));

  return (
    <main>
      <PageHeader title="ההזמנות שלי" />
      {orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptIcon className="h-8 w-8" />}
          title="עוד אין הזמנות"
          text="כאן תוכלו לעקוב אחרי הסטטוס של כל הזמנה"
          action={
            <Link href="/catalog" className="btn-brand">
              להזמנה ראשונה
            </Link>
          }
        />
      ) : (
        <Container className="max-w-3xl space-y-8 py-5">
          {upcoming.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-xl font-bold">הזמנות פעילות</h2>
              <ul className="grid gap-3">
                {upcoming.map((o) => (
                  <li key={o.id}>
                    <OrderCard o={o} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-xl font-bold text-ink-soft">הזמנות קודמות</h2>
              <ul className="grid gap-3">
                {past.map((o) => (
                  <li key={o.id}>
                    <OrderCard o={o} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Container>
      )}
    </main>
  );
}

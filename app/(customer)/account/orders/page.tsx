import Link from "next/link";
import { ArrowLeft } from "@/components/icons";
import { EmptyState, OrderStatusChip, PageHeader, PaymentStatusChip } from "@/components/ui";
import { formatDateHe, formatILS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

export default async function MyOrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", user!.id)
    .or("payment_status.eq.paid,order_status.neq.pending_payment")
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as Order[];

  return (
    <main>
      <PageHeader title="ההזמנות שלי" />
      {orders.length === 0 ? (
        <EmptyState title="עוד אין הזמנות" action={<Link href="/catalog" className="btn-gold">להזמנה ראשונה</Link>} />
      ) : (
        <ul className="space-y-3 p-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/account/orders/${o.id}`} className="card block space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">הזמנה #{o.order_number}</span>
                  <OrderStatusChip status={o.order_status} />
                </div>
                <p className="text-sm text-ink-soft">
                  {formatDateHe(o.start_date)} – {formatDateHe(o.end_date)} · {o.city}
                </p>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <b>{formatILS(Number(o.total))}</b>
                    <PaymentStatusChip status={o.payment_status} />
                  </span>
                  <ArrowLeft className="h-5 w-5 text-gold" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

import { notFound } from "next/navigation";
import { reorder } from "@/app/actions/order";
import { OrderSummary } from "@/components/OrderSummary";
import { OrderTimeline } from "@/components/OrderTimeline";
import { Container, OrderStatusChip, PageHeader, PaymentStatusChip } from "@/components/ui";
import { isDemo } from "@/lib/catalog";
import { formatDateHe } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { Order, OrderItem } from "@/lib/types";

export default async function MyOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isDemo()) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("*, items:order_items(*)").eq("id", id).single();
  if (!data) notFound(); // RLS: customers only see their own orders
  const order = data as Order & { items: OrderItem[] };

  return (
    <main>
      <PageHeader title={`הזמנה #${order.order_number}`} back="/account/orders" />
      <Container className="max-w-3xl space-y-4 py-5">
        <section className="card space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusChip status={order.order_status} />
            <PaymentStatusChip status={order.payment_status} />
          </div>
          <OrderTimeline status={order.order_status} />
        </section>

        <section className="card space-y-1.5 p-5 text-sm">
          <p>
            <b>תקופת השכרה:</b> {formatDateHe(order.start_date)} – {formatDateHe(order.end_date)} ({order.billing_days} ימים)
          </p>
          <p>
            <b>כתובת אספקה:</b> {order.street} {order.house_no}, {order.city}
            {order.venue_name && ` · ${order.venue_name}`}
          </p>
          {order.directions && (
            <p>
              <b>הוראות הגעה:</b> {order.directions}
            </p>
          )}
          <p>
            <b>תשלומים:</b> {order.installments}
          </p>
        </section>

        <OrderSummary
          days={order.billing_days}
          total={Number(order.total)}
          lines={order.items.map((i) => ({
            key: i.id,
            name: i.item_name,
            qty: i.qty,
            dailyPrice: Number(i.unit_daily_price),
            days: i.billing_days,
            lineTotal: Number(i.line_total),
          }))}
        />

        <form action={reorder.bind(null, order.id)}>
          <button className="btn-ghost w-full">הזמנה חוזרת על בסיס הזמנה זו</button>
        </form>
      </Container>
    </main>
  );
}

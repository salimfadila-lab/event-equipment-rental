import Link from "next/link";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { OrderStatusChip } from "@/components/ui";
import { ORDER_SELECT, getAllVariants, type AdminOrder } from "@/lib/admin";
import { addDays, formatDateHe, todayIso } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";

const CARDS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "הזמנות חדשות שאושרו" },
  { status: "preparing", label: "בהכנה (טרם סופקו)" },
  { status: "delivered", label: "נמסרו ללקוח" },
  { status: "awaiting_pickup", label: "ממתינות לאיסוף" },
  { status: "completed", label: "הסתיימו" },
  { status: "cancelled", label: "בוטלו" },
];

export default async function AdminDashboard() {
  const supabase = await createClient();
  const today = todayIso();
  const week = addDays(today, 7);

  const counts = await Promise.all(
    CARDS.map(async (c) => {
      const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", c.status);
      return count ?? 0;
    }),
  );

  const [{ data: deliveries }, { data: pickups }, { data: recent }, { data: lowSetting }] = await Promise.all([
    supabase.from("orders").select(ORDER_SELECT).in("order_status", ["confirmed", "preparing"]).gte("start_date", today).lte("start_date", week).order("start_date"),
    supabase.from("orders").select(ORDER_SELECT).in("order_status", ["delivered", "awaiting_pickup"]).lte("end_date", week).order("end_date"),
    supabase.from("orders").select(ORDER_SELECT).eq("payment_status", "paid").order("created_at", { ascending: false }).limit(8),
    supabase.from("settings").select("value").eq("key", "low_stock_threshold").single(),
  ]);

  const threshold = Number(lowSetting?.value ?? 10);
  const variants = await getAllVariants();
  const { data: avail } = variants.length
    ? await supabase.rpc("get_availability", { p_variant_ids: variants.map((v) => v.id), p_start: addDays(today, 1), p_end: addDays(today, 30) })
    : { data: [] };
  const low = ((avail ?? []) as { variant_id: string; available: number; total_stock: number }[])
    .filter((a) => a.available < threshold)
    .map((a) => ({ ...a, v: variants.find((v) => v.id === a.variant_id)! }))
    .sort((a, b) => a.available - b.available);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">לוח בקרה</h1>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {CARDS.map((c, i) => (
          <Link key={c.status} href={`/admin/orders?status=${c.status}`} className="card p-4 hover:ring-2 hover:ring-brand/30">
            <p className="text-3xl font-bold text-brand-deep">{counts[i]}</p>
            <p className="mt-1 text-sm text-ink-soft">{c.label}</p>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-4">
          <h2 className="mb-3 font-display text-lg font-bold">אספקות ב-7 הימים הקרובים</h2>
          <OrderMiniList orders={(deliveries ?? []) as AdminOrder[]} dateKey="start_date" empty="אין אספקות קרובות" />
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-display text-lg font-bold">איסופים קרובים / באיחור</h2>
          <OrderMiniList orders={(pickups ?? []) as AdminOrder[]} dateKey="end_date" empty="אין איסופים קרובים" />
        </section>
        <section className="card p-4">
          <h2 className="mb-1 font-semibold">התראות מלאי נמוך</h2>
          <p className="mb-3 text-xs text-muted">זמינות מינימלית ב-30 הימים הקרובים, מתחת ל-{threshold}</p>
          {low.length === 0 ? (
            <p className="text-sm text-muted">אין התראות</p>
          ) : (
            <ul className="divide-y divide-line/50 text-sm">
              {low.slice(0, 12).map((l) => (
                <li key={l.variant_id} className="flex items-center justify-between py-2">
                  <Link href={`/admin/availability?variant=${l.variant_id}`} className="hover:text-brand-deep">
                    {l.v.productName} {l.v.label && <span className="text-muted">· {l.v.label}</span>}
                  </Link>
                  <span className={`chip ${l.available <= 0 ? "bg-err-soft text-err" : "bg-warn-soft text-warn"}`}>
                    {l.available} / {l.total_stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card overflow-x-auto p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">הזמנות אחרונות</h2>
          <Link href="/admin/orders" className="text-sm text-brand-deep">
            לכל ההזמנות
          </Link>
        </div>
        <OrdersTable orders={(recent ?? []) as AdminOrder[]} />
      </section>
    </div>
  );
}

function OrderMiniList({ orders, dateKey, empty }: { orders: AdminOrder[]; dateKey: "start_date" | "end_date"; empty: string }) {
  if (!orders.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line/50 text-sm">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 py-2 hover:text-brand-deep">
            <span>
              <b>{formatDateHe(o[dateKey])}</b> · #{o.order_number} · {o.customer?.full_name} · {o.city}
            </span>
            <OrderStatusChip status={o.order_status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

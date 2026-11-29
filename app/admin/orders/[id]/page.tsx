import Link from "next/link";
import { notFound } from "next/navigation";
import { setOrderStatus } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { OrderSummary } from "@/components/OrderSummary";
import { OrderTimeline } from "@/components/OrderTimeline";
import { OrderStatusChip, PaymentStatusChip } from "@/components/ui";
import { ORDER_SELECT, type AdminOrder } from "@/lib/admin";
import { formatDateHe, formatILS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type OrderItem, type PaymentStatus } from "@/lib/types";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: items }, { data: payments }, { data: audit }] = await Promise.all([
    supabase.from("orders").select(ORDER_SELECT).eq("id", id).single(),
    supabase.from("order_items").select("*").eq("order_id", id),
    supabase.from("payments").select("*").eq("order_id", id).order("created_at"),
    supabase.from("audit_log").select("*").eq("entity", "orders").eq("entity_id", id).order("at", { ascending: false }).limit(20),
  ]);
  if (!data) notFound();
  const o = data as AdminOrder;
  const lines = (items ?? []) as OrderItem[];

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/orders" className="text-sm text-brand-deep">
          → הזמנות
        </Link>
        <h1 className="font-display text-3xl font-bold">הזמנה #{o.order_number}</h1>
        <OrderStatusChip status={o.order_status} />
        <PaymentStatusChip status={o.payment_status} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card space-y-1 p-4 text-sm">
          <h2 className="mb-2 font-semibold">לקוח</h2>
          <p>{o.customer?.full_name}</p>
          <p>
            טלפון:{" "}
            <a href={`tel:${o.customer?.phone}`} dir="ltr" className="text-brand-deep">
              {o.customer?.phone}
            </a>
          </p>
          <p>
            דוא״ל:{" "}
            <a href={`mailto:${o.customer?.email}`} dir="ltr" className="text-brand-deep">
              {o.customer?.email}
            </a>
          </p>
          <h2 className="mb-2 mt-4 font-semibold">אספקה</h2>
          <p>
            {o.street} {o.house_no}, {o.city}
          </p>
          {o.venue_name && <p>מקום: {o.venue_name}</p>}
          {o.directions && <p>הוראות הגעה: {o.directions}</p>}
          <p className="pt-2">
            <b>השכרה:</b> {formatDateHe(o.start_date)} – {formatDateHe(o.end_date)} ({o.billing_days} ימים)
          </p>
          <p className="text-muted">
            מלאי חסום: {formatDateHe(o.block_start)} – {formatDateHe(o.block_end)}
          </p>
        </section>

        <section className="card space-y-4 p-4">
          <h2 className="font-semibold">סטטוס הזמנה</h2>
          <OrderTimeline status={o.order_status} />
          {o.order_status !== "cancelled" && (
            <AdminForm action={setOrderStatus}>
              <input type="hidden" name="order_id" value={o.id} />
              <select name="status" defaultValue={o.order_status} className="field">
                {Object.entries(ORDER_STATUS_LABEL)
                  .filter(([k]) => k !== "pending_payment")
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
              </select>
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" name="confirm_cancel" className="h-4 w-4" />
                אני מאשר/ת ביטול (רלוונטי רק לבחירת &quot;בוטלה&quot; — משחרר את המלאי)
              </label>
            </AdminForm>
          )}
          <div className="text-sm">
            <h3 className="mb-1 font-semibold">תשלומים</h3>
            <p>
              {o.installments} תשלומים · {formatILS(Number(o.total))}
            </p>
            <ul className="mt-1 space-y-1 text-xs text-muted">
              {(payments ?? []).map((p) => (
                <li key={p.id} dir="ltr" className="text-end">
                  {new Date(p.created_at).toLocaleString("he-IL")} · {p.provider} · {p.provider_txn_id} ·{" "}
                  {PAYMENT_STATUS_LABEL[p.status as PaymentStatus]}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <OrderSummary
        days={o.billing_days}
        total={Number(o.total)}
        lines={lines.map((i) => ({
          key: i.id,
          name: i.item_name,
          qty: i.qty,
          dailyPrice: Number(i.unit_daily_price),
          days: i.billing_days,
          lineTotal: Number(i.line_total),
        }))}
      />

      <section className="card p-4 text-sm">
        <h2 className="mb-2 font-semibold">היסטוריית שינויים</h2>
        <ul className="space-y-1 text-xs text-ink-soft">
          {(audit ?? []).map((a) => (
            <li key={a.id}>
              {new Date(a.at).toLocaleString("he-IL")} · {a.action}
              {a.diff?.order_status && ` · סטטוס: ${ORDER_STATUS_LABEL[a.diff.order_status.from as keyof typeof ORDER_STATUS_LABEL] ?? ""} ← ${ORDER_STATUS_LABEL[a.diff.order_status.to as keyof typeof ORDER_STATUS_LABEL] ?? ""}`}
              {a.diff?.payment_status && ` · תשלום: ${a.diff.payment_status.to}`}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

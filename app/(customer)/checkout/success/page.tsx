import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { formatDateHe, formatILS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/catalog";

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: id } = await searchParams;
  if (!id || isDemo()) notFound();
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("*").eq("id", id).single();
  if (!order || order.payment_status !== "paid") notFound();

  return (
    <main className="mx-auto max-w-lg p-4 pt-10 md:pt-16">
      <div className="card space-y-5 p-6 text-center md:p-10 animate-rise">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ok-soft text-ok">
          <CheckIcon className="h-9 w-9" />
        </span>
        <h1 className="font-display text-3xl font-bold">ההזמנה אושרה!</h1>
        <p className="text-ink-soft">
          מספר הזמנה <b className="text-ink">#{order.order_number}</b>. אישור נשלח גם לדוא״ל שלכם.
        </p>
        <div className="rounded-lg bg-surface-mid p-4 text-start text-sm">
          <p>
            <b>תקופה:</b> {formatDateHe(order.start_date)} – {formatDateHe(order.end_date)} ({order.billing_days} ימים)
          </p>
          <p>
            <b>אספקה ל:</b> {order.street} {order.house_no}, {order.city}
          </p>
          <p>
            <b>שולם:</b> {formatILS(Number(order.total))} ב-{order.installments} תשלומים
          </p>
        </div>
        <p className="text-xs text-muted">ניצור קשר לתיאום שעת האספקה והאיסוף.</p>
        <div className="grid gap-2">
          <Link href={`/account/orders/${order.id}`} className="btn-brand">
            לפרטי ההזמנה
          </Link>
          <Link href="/" className="btn-ghost">
            חזרה לדף הבית
          </Link>
        </div>
      </div>
    </main>
  );
}

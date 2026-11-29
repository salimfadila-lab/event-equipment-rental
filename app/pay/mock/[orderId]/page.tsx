import { notFound } from "next/navigation";
import { CardIcon } from "@/components/icons";
import { formatILS } from "@/lib/pricing";
import { mockCallbackUrl } from "@/lib/payments/mock";
import { createClient } from "@/lib/supabase/server";

/** Stand-in for a hosted payment page. Remove when a real provider is connected. */
export default async function MockPaymentPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, total, installments, payment_status, hold_expires_at")
    .eq("id", orderId)
    .single();
  if (!order) notFound();

  const amount = Number(order.total);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-4">
      <div className="card space-y-5 p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-dark text-brand-soft">
            <CardIcon />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-warn">סביבת בדיקה — סליקה מדומה</p>
            <h1 className="text-xl font-bold">תשלום עבור הזמנה #{order.order_number}</h1>
          </div>
        </div>
        <div className="rounded-lg bg-surface-mid p-4">
          <div className="flex justify-between text-sm text-ink-soft">
            <span>מספר תשלומים</span>
            <span>{order.installments}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-semibold">סכום</span>
            <span className="text-2xl font-bold text-brand-deep">{formatILS(amount)}</span>
          </div>
        </div>
        <p className="text-sm text-ink-soft">
          כאן יופיע דף הסליקה של ספק התשלומים. במצב בדיקה אפשר לדמות תשלום שאושר או נדחה.
        </p>
        {order.payment_status === "paid" ? (
          <a href={`/checkout/success?order=${order.id}`} className="btn-brand w-full">ההזמנה כבר שולמה — לצפייה</a>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <a href={mockCallbackUrl(order.id, amount, "success")} className="btn-brand">
              אישור תשלום
            </a>
            <a href={mockCallbackUrl(order.id, amount, "fail")} className="btn-ghost">
              דחיית תשלום
            </a>
          </div>
        )}
      </div>
    </main>
  );
}

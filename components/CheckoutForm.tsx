"use client";

import { useActionState } from "react";
import { placeOrder } from "@/app/actions/order";
import { CardIcon } from "@/components/icons";
import { formatILS } from "@/lib/pricing";

export function CheckoutForm({
  idempotencyKey,
  total,
  maxInstallments,
  policy,
}: {
  idempotencyKey: string;
  total: number;
  maxInstallments: number;
  policy: string;
}) {
  const [state, action, pending] = useActionState(placeOrder, undefined);
  const f = state?.fields ?? {};

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="idempotency_key" value={idempotencyKey} />

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">כתובת למשלוח</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 block">
            <span className="label">עיר *</span>
            <input name="city" required defaultValue={f.city} className="field" autoComplete="address-level2" />
          </label>
          <label className="block">
            <span className="label">רחוב *</span>
            <input name="street" required defaultValue={f.street} className="field" autoComplete="address-line1" />
          </label>
          <label className="block">
            <span className="label">מספר בית / מתחם *</span>
            <input name="house_no" required defaultValue={f.house_no} className="field" />
          </label>
          <label className="col-span-2 block">
            <span className="label">שם המקום (אם רלוונטי)</span>
            <input name="venue_name" defaultValue={f.venue_name} className="field" placeholder="לדוגמה: גן אירועים" />
          </label>
          <label className="col-span-2 block">
            <span className="label">הוראות הגעה</span>
            <textarea name="directions" rows={2} defaultValue={f.directions} className="field" />
          </label>
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CardIcon className="h-5 w-5 text-gold" /> מספר תשלומים
        </h2>
        <select name="installments" defaultValue={f.installments ?? "1"} className="field">
          {Array.from({ length: maxInstallments }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1 ? `תשלום אחד — ${formatILS(total)}` : `${n} תשלומים — כ-${formatILS(Math.round((total / n) * 100) / 100)} לחודש`}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted">התשלום בכרטיס אשראי בלבד, באמצעות דף סליקה מאובטח. אין אפשרות תשלום במזומן.</p>
      </section>

      <section className="card space-y-2 p-4 text-sm">
        <h2 className="font-semibold">מדיניות ביטולים</h2>
        <p className="whitespace-pre-line text-ink-soft">{policy}</p>
        <label className="flex items-center gap-2 pt-1">
          <input type="checkbox" name="accept_policy" required className="h-5 w-5 accent-[var(--color-gold)]" />
          קראתי ואני מאשר/ת את מדיניות הביטולים
        </label>
      </section>

      {state?.error && <p className="rounded-lg bg-err-soft px-3 py-2 text-sm text-err">{state.error}</p>}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/60 bg-surface/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-muted">סה״כ לתשלום</p>
            <p className="text-xl font-bold">{formatILS(total)}</p>
          </div>
          <button type="submit" className="btn-gold min-w-40" disabled={pending}>
            {pending ? "שומר מלאי…" : "מעבר לתשלום"}
          </button>
        </div>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { placeOrder } from "@/app/actions/order";
import { CardIcon, LockIcon, TruckIcon } from "@/components/icons";
import { formatILS } from "@/lib/pricing";

function Section({ n, title, icon, children }: { n: number; title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card p-4 md:p-6">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-dark text-sm font-bold text-white">{n}</span>
        <span className="flex-1">{title}</span>
        <span className="text-brand">{icon}</span>
      </h2>
      {children}
    </section>
  );
}

export function CheckoutForm({
  idempotencyKey,
  total,
  maxInstallments,
  policy,
  summary,
}: {
  idempotencyKey: string;
  total: number;
  maxInstallments: number;
  policy: string;
  summary: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(placeOrder, undefined);
  const f = state?.fields ?? {};
  const [installments, setInstallments] = useState(Number(f.installments ?? 1));
  const options = Array.from({ length: maxInstallments }, (_, i) => i + 1);
  const quick = options.filter((n) => [1, 3, 6, 12].includes(n));

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <input type="hidden" name="idempotency_key" value={idempotencyKey} />
      <input type="hidden" name="installments" value={installments} />

      <div className="space-y-5">
        <Section n={1} title="כתובת לאספקה" icon={<TruckIcon />}>
          <div className="grid grid-cols-6 gap-3">
            <label className="col-span-6 sm:col-span-2">
              <span className="label">עיר *</span>
              <input name="city" required defaultValue={f.city} className="field" autoComplete="address-level2" />
            </label>
            <label className="col-span-4 sm:col-span-3">
              <span className="label">רחוב *</span>
              <input name="street" required defaultValue={f.street} className="field" autoComplete="address-line1" />
            </label>
            <label className="col-span-2 sm:col-span-1">
              <span className="label">מספר *</span>
              <input name="house_no" required defaultValue={f.house_no} className="field" inputMode="numeric" />
            </label>
            <label className="col-span-6">
              <span className="label">
                שם המקום <span className="font-normal text-muted">(לא חובה)</span>
              </span>
              <input name="venue_name" defaultValue={f.venue_name} className="field" placeholder="לדוגמה: גן אירועים, חצר פרטית" />
            </label>
            <label className="col-span-6">
              <span className="label">
                הוראות הגעה <span className="font-normal text-muted">(לא חובה)</span>
              </span>
              <textarea name="directions" rows={2} defaultValue={f.directions} className="field min-h-20" placeholder="חניה, כניסה למשאית, קומה…" />
            </label>
          </div>
        </Section>

        <Section n={2} title="מספר תשלומים" icon={<CardIcon />}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="מספר תשלומים">
            {quick.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={installments === n}
                onClick={() => setInstallments(n)}
                className={`rounded-xl border p-3 text-start transition ${
                  installments === n ? "border-brand bg-brand-tint/50 shadow-[0_0_0_3px_rgba(37, 99, 235,0.15)]" : "border-line hover:border-line-strong"
                }`}
              >
                <span className="block font-semibold">{n === 1 ? "תשלום אחד" : `${n} תשלומים`}</span>
                <span className="block text-xs text-muted">{n === 1 ? formatILS(total) : `${formatILS(Math.round((total / n) * 100) / 100)} לחודש`}</span>
              </button>
            ))}
          </div>
          {options.length > quick.length && (
            <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
              או בחרו:
              <select value={installments} onChange={(e) => setInstallments(Number(e.target.value))} className="field min-h-10 w-auto py-1.5">
                {options.map((n) => (
                  <option key={n} value={n}>
                    {n} תשלומים
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="mt-3 text-xs text-muted">תשלום בכרטיס אשראי בלבד, בדף סליקה מאובטח. אין אפשרות לתשלום במזומן.</p>
        </Section>

        <Section n={3} title="מדיניות ביטולים" icon={null}>
          <p className="max-h-40 overflow-y-auto whitespace-pre-line rounded-lg bg-surface-low p-3 text-sm text-ink-soft">{policy || "מדיניות הביטולים תעודכן על ידי העסק."}</p>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" name="accept_policy" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand)]" />
            קראתי ואני מאשר/ת את מדיניות הביטולים
          </label>
        </Section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
        {summary}
        {state?.error && (
          <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-sm text-err">
            {state.error}
          </p>
        )}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-6px_24px_rgba(29,27,24,0.08)] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="flex items-center gap-3">
            <div className="shrink-0 lg:hidden">
              <p className="text-xs text-muted">{installments > 1 ? `${installments} תשלומים` : "לתשלום"}</p>
              <p className="text-xl font-bold">{formatILS(total)}</p>
            </div>
            <button type="submit" className="btn-brand flex-1 text-base" disabled={pending}>
              <LockIcon className="h-4 w-4" />
              {pending ? "שומרים את הציוד עבורך…" : "מעבר לתשלום מאובטח"}
            </button>
          </div>
        </div>
        <p className="hidden text-center text-xs text-muted lg:block">הציוד נשמר עבורכם למשך זמן התשלום</p>
      </aside>
    </form>
  );
}

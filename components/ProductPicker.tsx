"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/app/actions/cart";
import { BagIcon, CheckIcon, MinusIcon, PlusIcon } from "@/components/icons";
import { AvailabilityBadge, Swatch } from "@/components/ui";
import { formatILS, lineTotal } from "@/lib/pricing";

export interface PickerVariant {
  id: string;
  label: string;
  color: string | null;
  price: number;
  available: number | null;
  inCart: number;
}

const QUICK = [10, 50, 100];

export function ProductPicker({
  variants,
  days,
  unitLabel,
  datesHref,
}: {
  variants: PickerVariant[];
  days: number | null;
  unitLabel: string;
  datesHref: string;
}) {
  const router = useRouter();
  const firstAvailable = variants.find((v) => v.available === null || v.available > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState(firstAvailable?.id);
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];
  const [qty, setQty] = useState(selected?.inCart || 1);
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = selected?.available ?? Infinity;
  const total = useMemo(() => (days && selected ? lineTotal(selected.price, qty, days) : null), [days, selected, qty]);

  if (!selected) return null;
  const soldOut = selected.available !== null && selected.available <= 0;
  const over = qty > max;

  const choose = (v: PickerVariant) => {
    setSelectedId(v.id);
    setQty(v.inCart || 1);
    setAdded(false);
    setError(null);
  };
  const changeQty = (n: number) => {
    setQty(Math.max(1, Math.floor(n) || 1));
    setAdded(false);
    setError(null);
  };

  const submit = () => {
    setError(null);
    if (days === null) {
      router.push(datesHref);
      return;
    }
    if (over) {
      setError(`ניתן להזמין עד ${max} בתאריכים שבחרתם`);
      return;
    }
    start(async () => {
      const res = await addToCart(selected.id, qty);
      if (res?.error) setError(res.error);
      else {
        setAdded(true);
        router.refresh();
      }
    });
  };

  const actionLabel = days === null ? "בחירת תאריכים" : pending ? "מוסיף…" : selected.inCart ? "עדכון כמות בסל" : "הוספה לסל";

  return (
    <div className="mt-6 space-y-6 pb-32 md:pb-0">
      {variants.length > 1 && (
        <section>
          <h2 className="mb-2.5 text-sm font-semibold text-ink-soft">
            בחרו אפשרות: <span className="text-ink">{selected.label}</span>
          </h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="אפשרויות">
            {variants.map((v) => {
              const isSel = v.id === selected.id;
              const out = v.available !== null && v.available <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={isSel}
                  onClick={() => choose(v)}
                  className={`relative flex min-h-12 items-center gap-2 rounded-xl border px-4 text-sm transition ${
                    isSel ? "border-brand bg-brand-tint/50 font-semibold shadow-[0_0_0_3px_rgba(140, 42, 65,0.15)]" : "border-line bg-surface hover:border-line-strong"
                  } ${out ? "text-muted line-through decoration-muted/60" : ""}`}
                >
                  <Swatch color={v.color} size="md" />
                  {v.label}
                  {v.inCart > 0 && (
                    <span className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full bg-ok text-white" title="בסל">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-low px-4 py-3">
        <p>
          <span className="font-display text-2xl font-bold text-brand-deep">{formatILS(selected.price)}</span>
          <span className="text-sm text-muted"> ל{unitLabel} ליום</span>
        </p>
        <AvailabilityBadge available={selected.available} wanted={qty} />
      </section>

      <section>
        <h2 className="mb-2.5 text-sm font-semibold text-ink-soft">כמות</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className={`flex items-center rounded-xl border bg-surface ${over ? "border-err" : "border-line"}`}>
            <button type="button" className="flex h-12 w-12 items-center justify-center text-ink-soft disabled:opacity-30" onClick={() => changeQty(qty - 1)} disabled={qty <= 1} aria-label="הפחתה">
              <MinusIcon />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={Number.isFinite(max) ? max : undefined}
              value={qty}
              onChange={(e) => changeQty(Number(e.target.value))}
              className="h-12 w-20 border-x border-line bg-transparent text-center text-lg font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              aria-label="כמות"
            />
            <button type="button" className="flex h-12 w-12 items-center justify-center text-ink-soft disabled:opacity-30" onClick={() => changeQty(qty + 1)} disabled={qty >= max} aria-label="הוספה">
              <PlusIcon />
            </button>
          </div>
          <div className="flex gap-1.5">
            {QUICK.filter((q) => q <= max).map((q) => (
              <button key={q} type="button" onClick={() => changeQty(q)} className={`chip border px-3 py-1.5 text-sm ${qty === q ? "border-brand bg-brand-tint text-brand-deep" : "border-line bg-surface text-ink-soft hover:border-line-strong"}`}>
                {q}
              </button>
            ))}
          </div>
          {Number.isFinite(max) && <span className="text-xs text-muted">עד {max} זמינים</span>}
        </div>
      </section>

      {days !== null && total !== null && (
        <section className="rounded-xl border border-brand/30 bg-gradient-to-l from-brand-tint/50 to-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm text-ink-soft">
              {qty} × {formatILS(selected.price)} × {days} {days === 1 ? "יום" : "ימים"}
            </p>
            <p className="font-display text-3xl font-bold">{formatILS(total)}</p>
          </div>
          <p className="mt-1 text-xs text-muted">כולל הובלה, איסוף ומע״מ</p>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-sm text-err">
          {error}
        </p>
      )}

      {/* action bar: fixed on mobile, inline on desktop */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-6px_24px_rgba(35,20,23,0.08)] backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        {added ? (
          <div className="flex items-center gap-3">
            <p className="flex flex-1 items-center gap-2 font-medium text-ok">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ok-soft">
                <CheckIcon className="h-4 w-4" />
              </span>
              נוסף לסל
            </p>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setAdded(false)}>
              המשך קנייה
            </button>
            <Link href="/cart" className="btn-brand btn-sm">
              <BagIcon className="h-4 w-4" /> לסל
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex-1 md:hidden">
              <p className="text-xs text-muted">{days ? "סה״כ לפריט" : "מחיר ליום"}</p>
              <p className="text-xl font-bold">{formatILS(total ?? selected.price)}</p>
            </div>
            <button type="button" className="btn-brand min-w-40 text-base md:w-full" onClick={submit} disabled={pending || soldOut}>
              {soldOut ? "לא זמין בתאריכים אלו" : actionLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

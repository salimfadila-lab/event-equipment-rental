"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/app/actions/cart";
import { CheckIcon, MinusIcon, PlusIcon } from "@/components/icons";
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

  const choose = (v: PickerVariant) => {
    setSelectedId(v.id);
    setQty(v.inCart || 1);
    setAdded(false);
  };

  const submit = () => {
    setError(null);
    if (days === null) {
      router.push(datesHref);
      return;
    }
    if (qty > max) {
      setError(`ניתן להזמין עד ${max} בתאריכים שבחרתם`);
      return;
    }
    start(async () => {
      const res = await addToCart(selected.id, qty);
      if (res?.error) setError(res.error);
      else setAdded(true);
    });
  };

  return (
    <>
      <div className="space-y-6 px-4 pb-36 pt-4">
        {variants.length > 1 && (
          <section>
            <h2 className="mb-2 font-semibold">אפשרויות</h2>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => {
                const isSel = v.id === selected.id;
                const out = v.available !== null && v.available <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => choose(v)}
                    className={`flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm transition ${
                      isSel ? "border-gold bg-gold-tint/50 font-semibold ring-2 ring-gold/30" : "border-line bg-surface"
                    } ${out ? "opacity-50" : ""}`}
                    aria-pressed={isSel}
                  >
                    <Swatch color={v.color} />
                    {v.label}
                    {v.inCart > 0 && <CheckIcon className="h-4 w-4 text-ok" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="flex flex-wrap items-center justify-between gap-2">
          <AvailabilityBadge available={selected.available} wanted={qty} />
          <p>
            <span className="text-xl font-bold text-gold-deep">{formatILS(selected.price)}</span>
            <span className="text-sm text-muted"> מחיר ליום ל{unitLabel}</span>
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-semibold">כמות</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-line bg-surface">
              <button type="button" className="p-3 text-ink-soft disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="הפחת">
                <MinusIcon />
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={Number.isFinite(max) ? max : undefined}
                value={qty}
                onChange={(e) => {
                  const n = Math.floor(Number(e.target.value));
                  setQty(Number.isFinite(n) && n > 0 ? n : 1);
                  setAdded(false);
                }}
                className="w-20 border-x border-line bg-transparent py-2 text-center text-lg font-semibold outline-none"
                aria-label="כמות"
              />
              <button
                type="button"
                className="p-3 text-ink-soft disabled:opacity-30"
                onClick={() => setQty((q) => q + 1)}
                disabled={qty >= max}
                aria-label="הוסף"
              >
                <PlusIcon />
              </button>
            </div>
            {Number.isFinite(max) && <span className="text-sm text-muted">מקסימום {max}</span>}
          </div>
        </section>

        {days !== null && total !== null && (
          <section className="rounded-lg border border-gold/30 bg-gold-tint/30 p-4">
            <p className="text-sm text-ink-soft" dir="rtl">
              {qty} × {formatILS(selected.price)} × {days} ימים
            </p>
            <p className="mt-1 text-2xl font-bold">{formatILS(total)}</p>
            <p className="mt-1 text-xs text-muted">כולל הובלה, איסוף ומע״מ</p>
          </section>
        )}

        {error && <p className="rounded-lg bg-err-soft px-3 py-2 text-sm text-err">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/60 bg-surface/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {added ? (
            <>
              <p className="flex flex-1 items-center gap-1.5 font-medium text-ok">
                <CheckIcon /> נוסף לסל
              </p>
              <Link href="/cart" className="btn-gold">
                מעבר לסל
              </Link>
            </>
          ) : (
            <>
              <div className="flex-1">
                <p className="text-xs text-muted">{days ? "סה״כ לפריט" : "מחיר ליום"}</p>
                <p className="text-xl font-bold">{formatILS(total ?? selected.price)}</p>
              </div>
              <button
                type="button"
                className="btn-gold min-w-40"
                onClick={submit}
                disabled={pending || (selected.available !== null && selected.available <= 0)}
              >
                {days === null ? "בחירת תאריכים" : pending ? "מוסיף…" : selected.inCart ? "עדכון בסל" : "הוסף לסל"}
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

"use client";

import { useTransition } from "react";
import { removeItem, updateQty } from "@/app/actions/cart";
import { MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { AvailabilityBadge, ProductImage } from "@/components/ui";
import { formatILS } from "@/lib/pricing";
import type { QuoteLine } from "@/lib/catalog";

export function CartLine({ line, days }: { line: QuoteLine; days: number | null }) {
  const [pending, start] = useTransition();
  const set = (q: number) => start(() => updateQty(line.variantId, q));

  return (
    <li className={`card flex gap-3 p-3 ${pending ? "opacity-60" : ""}`}>
      <ProductImage src={line.imageUrl} alt={line.name} className="h-20 w-20 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold leading-tight">{line.name}</p>
            {line.variant && <p className="text-sm text-muted">{line.variant}</p>}
          </div>
          <button type="button" onClick={() => start(() => removeItem(line.variantId))} className="p-1 text-muted hover:text-err" aria-label="הסר">
            <TrashIcon className="h-5 w-5" />
          </button>
        </div>
        <p className="text-xs text-muted">
          {formatILS(line.dailyPrice)} ליום ל{line.unitLabel}
          {days ? ` · ${days} ימים` : ""}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center rounded-lg border border-line">
            <button type="button" className="p-2 disabled:opacity-30" onClick={() => set(line.qty - 1)} disabled={pending || line.qty <= 1} aria-label="הפחת">
              <MinusIcon className="h-4 w-4" />
            </button>
            <input
              key={line.qty}
              type="number"
              inputMode="numeric"
              defaultValue={line.qty}
              min={1}
              onBlur={(e) => {
                const n = Math.floor(Number(e.target.value));
                if (n > 0 && n !== line.qty) set(n);
              }}
              className="w-14 bg-transparent text-center font-semibold outline-none"
              aria-label="כמות"
            />
            <button
              type="button"
              className="p-2 disabled:opacity-30"
              onClick={() => set(line.qty + 1)}
              disabled={pending || (line.available !== null && line.qty >= line.available)}
              aria-label="הוסף"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
          <p className="font-bold">{days ? formatILS(line.lineTotal) : "—"}</p>
        </div>
        {line.available !== null && !line.ok && (
          <div className="flex items-center gap-2">
            <AvailabilityBadge available={line.available} wanted={line.qty} />
            {line.available > 0 && (
              <button type="button" className="text-xs font-medium text-gold-deep underline" onClick={() => set(line.available!)}>
                עדכן ל-{line.available}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

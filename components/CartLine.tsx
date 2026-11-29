"use client";

import Link from "next/link";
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
    <li className={`card flex gap-3 p-3 transition md:gap-4 md:p-4 ${pending ? "opacity-60" : ""} ${!line.ok ? "border-err/40" : ""}`}>
      <Link href={`/product/${line.productId}`} className="shrink-0">
        <ProductImage src={line.imageUrl} alt={line.name} kind={line.kind} className="h-24 w-24 rounded-xl md:h-28 md:w-28" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/product/${line.productId}`} className="font-semibold leading-tight hover:text-brand-deep">
              {line.name}
            </Link>
            {line.variant && <p className="text-sm text-muted">{line.variant}</p>}
            <p className="mt-0.5 text-xs text-muted">
              {formatILS(line.dailyPrice)} ל{line.unitLabel} ליום
            </p>
          </div>
          <button
            type="button"
            onClick={() => start(() => removeItem(line.variantId))}
            className="-me-1 -mt-1 rounded-full p-2 text-muted transition hover:bg-err-soft hover:text-err"
            aria-label={`הסרת ${line.name} מהסל`}
          >
            <TrashIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center rounded-xl border border-line bg-surface">
            <button type="button" className="flex h-10 w-10 items-center justify-center disabled:opacity-30" onClick={() => set(line.qty - 1)} disabled={pending || line.qty <= 1} aria-label="הפחתה">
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
              className="h-10 w-14 bg-transparent text-center font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              aria-label="כמות"
            />
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center disabled:opacity-30"
              onClick={() => set(line.qty + 1)}
              disabled={pending || (line.available !== null && line.qty >= line.available)}
              aria-label="הוספה"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
          <p className="text-lg font-bold">{days ? formatILS(line.lineTotal) : "—"}</p>
        </div>

        {line.available !== null && !line.ok && (
          <div className="flex flex-wrap items-center gap-2">
            <AvailabilityBadge available={line.available} wanted={line.qty} />
            {line.available > 0 && (
              <button type="button" className="text-xs font-semibold text-brand-deep underline underline-offset-2" onClick={() => set(line.available!)}>
                עדכון ל-{line.available}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

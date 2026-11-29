import { formatILS } from "@/lib/pricing";

export interface SummaryLine {
  key: string;
  name: string;
  variant?: string;
  qty: number;
  dailyPrice: number;
  days: number;
  lineTotal: number;
}

/** Price breakdown shown before payment and on order pages (spec §4.5). */
export function OrderSummary({ lines, total, days }: { lines: SummaryLine[]; total: number; days: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line/60 px-4 py-3">
        <h3 className="font-display text-lg font-bold">פירוט ההזמנה</h3>
      </div>
      <ul className="divide-y divide-line/50">
        {lines.map((l) => (
          <li key={l.key} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium">{l.name}</p>
              {l.variant && <p className="text-xs text-muted">{l.variant}</p>}
              <p className="mt-0.5 text-xs text-muted">
                {l.qty} × {formatILS(l.dailyPrice)} × {l.days} {l.days === 1 ? "יום" : "ימים"}
              </p>
            </div>
            <p className="shrink-0 font-semibold">{formatILS(l.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-1.5 border-t border-brand/30 bg-gradient-to-l from-brand-tint/40 to-surface-low px-4 py-3 text-sm">
        <div className="flex justify-between text-ink-soft">
          <dt>ימי השכרה לחיוב</dt>
          <dd>{days}</dd>
        </div>
        <div className="flex justify-between text-ink-soft">
          <dt>הובלה ואיסוף</dt>
          <dd className="font-medium text-ok">כלול</dd>
        </div>
        <div className="flex items-baseline justify-between pt-1.5">
          <dt className="font-semibold">סה״כ לתשלום</dt>
          <dd className="font-display text-2xl font-bold text-brand-deep">{formatILS(total)}</dd>
        </div>
        <p className="text-end text-xs text-muted">כולל מע״מ</p>
      </dl>
    </div>
  );
}

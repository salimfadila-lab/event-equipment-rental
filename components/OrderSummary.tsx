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
      <table className="w-full text-sm">
        <thead className="bg-surface-mid text-xs text-ink-soft">
          <tr>
            <th className="p-2.5 text-start font-medium">מוצר</th>
            <th className="p-2.5 text-center font-medium">כמות</th>
            <th className="p-2.5 text-center font-medium">ליום</th>
            <th className="p-2.5 text-end font-medium">סה״כ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/50">
          {lines.map((l) => (
            <tr key={l.key}>
              <td className="p-2.5">
                <p className="font-medium">{l.name}</p>
                {l.variant && <p className="text-xs text-muted">{l.variant}</p>}
              </td>
              <td className="p-2.5 text-center">{l.qty}</td>
              <td className="p-2.5 text-center">{formatILS(l.dailyPrice)}</td>
              <td className="p-2.5 text-end font-medium">{formatILS(l.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="space-y-1 border-t border-gold/40 bg-gold-tint/25 p-3">
        <div className="flex justify-between text-sm text-ink-soft">
          <span>ימי השכרה לחיוב</span>
          <span>{days}</span>
        </div>
        <div className="flex justify-between text-sm text-ink-soft">
          <span>הובלה ואיסוף</span>
          <span>כלול</span>
        </div>
        <div className="flex items-baseline justify-between pt-1">
          <span className="font-semibold">סה״כ לתשלום (כולל מע״מ)</span>
          <span className="text-2xl font-bold text-gold-deep">{formatILS(total)}</span>
        </div>
      </div>
    </div>
  );
}

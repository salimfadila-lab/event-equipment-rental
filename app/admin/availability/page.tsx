import Link from "next/link";
import { getAllVariants } from "@/lib/admin";
import { addDays, todayIso } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

const WEEKDAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

function monthBounds(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const first = `${y}-${String(m).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  return { first, last, prev, next, firstWeekday: new Date(Date.UTC(y, m - 1, 1)).getUTCDay() };
}

export default async function AvailabilityPage({ searchParams }: { searchParams: Promise<{ variant?: string; month?: string }> }) {
  const sp = await searchParams;
  const variants = await getAllVariants();
  const selected = variants.find((v) => v.id === sp.variant) ?? variants[0];
  const month = sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayIso().slice(0, 7);
  const { first, last, prev, next, firstWeekday } = monthBounds(month);

  let days: { day: string; used: number; total_stock: number }[] = [];
  if (selected) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("get_variant_usage", { p_variant_id: selected.id, p_from: first, p_to: last });
    days = (data ?? []) as typeof days;
  }
  const today = todayIso();
  const monthName = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(first));

  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="font-display text-3xl font-bold">לוח זמינות</h1>
      <form className="card flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-64 flex-1">
          <span className="label">מוצר / וריאציה</span>
          <select name="variant" defaultValue={selected?.id} className="field">
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.productName} {v.label && `· ${v.label}`}
              </option>
            ))}
          </select>
        </label>
        <input type="hidden" name="month" value={month} />
        <button className="btn-brand min-h-10 text-sm">הצגה</button>
      </form>

      {selected && (
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <Link href={`?variant=${selected.id}&month=${prev}`} className="btn-ghost min-h-9 px-3 text-sm">
              → הקודם
            </Link>
            <h2 className="font-semibold">
              {monthName} · מלאי כולל {selected.total}
            </h2>
            <Link href={`?variant=${selected.id}&month=${next}`} className="btn-ghost min-h-9 px-3 text-sm">
              הבא ←
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1 font-medium text-muted">
                {w}
              </div>
            ))}
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`e${i}`} />
            ))}
            {days.map((d) => {
              const ratio = d.total_stock ? d.used / d.total_stock : 0;
              const tone =
                d.used === 0 ? "bg-surface-low" : ratio >= 1 ? "bg-err-soft text-err" : ratio >= 0.7 ? "bg-warn-soft text-warn" : "bg-brand-tint/60";
              return (
                <div key={d.day} className={`rounded-md p-1.5 ${tone} ${d.day === today ? "ring-2 ring-brand" : ""}`}>
                  <div className="font-semibold">{Number(d.day.slice(8))}</div>
                  <div>
                    {d.used}/{d.total_stock}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">המספרים: יחידות תפוסות / מלאי כולל, כולל ימי החסימה לפני ואחרי כל הזמנה. היום: {addDays(today, 0)}</p>
        </section>
      )}
    </div>
  );
}

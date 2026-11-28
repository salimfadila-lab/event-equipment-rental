// Pure pricing / date helpers. Mirrors the SQL rules in supabase/migrations/*_functions.sql.
// Dates are ISO strings "YYYY-MM-DD" handled in UTC to avoid timezone drift.

const DAY_MS = 86_400_000;

function toUtc(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Invalid date: ${iso}`);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return fromUtc(toUtc(iso) + days * DAY_MS);
}

/** Billing days: both start and end are rental days. Nov 1–3 → 3. */
export function billingDays(start: string, end: string): number {
  const diff = Math.round((toUtc(end) - toUtc(start)) / DAY_MS);
  if (diff < 0) throw new Error("end date is before start date");
  return diff + 1;
}

/** Stock is blocked one day before and one day after the rental. */
export function blockRange(start: string, end: string): { blockStart: string; blockEnd: string; days: number } {
  const blockStart = addDays(start, -1);
  const blockEnd = addDays(end, 1);
  return { blockStart, blockEnd, days: billingDays(blockStart, blockEnd) };
}

/** Rounds to agorot (2 decimals). */
function money(n: number): number {
  return Math.round(n * 100) / 100;
}

export function lineTotal(dailyPrice: number, qty: number, days: number): number {
  return money(dailyPrice * qty * days);
}

export interface PriceLine {
  dailyPrice: number;
  qty: number;
}

export function orderTotal(lines: PriceLine[], days: number): number {
  return money(lines.reduce((sum, l) => sum + lineTotal(l.dailyPrice, l.qty, days), 0));
}

export function validateRentalDates(start: string, end: string, today: string): string | null {
  if (!start || !end) return "יש לבחור תאריך התחלה ותאריך סיום";
  if (toUtc(start) <= toUtc(today)) return "תאריך ההתחלה חייב להיות מחר או מאוחר יותר";
  if (toUtc(end) < toUtc(start)) return "תאריך הסיום חייב להיות אחרי תאריך ההתחלה";
  return null;
}

const ils = new Intl.NumberFormat("he-IL", { maximumFractionDigits: 2 });

export function formatILS(n: number): string {
  return `${ils.format(n)} ₪`;
}

export function formatDateHe(iso: string): string {
  return new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(toUtc(iso)),
  );
}

export function todayIso(): string {
  // Israel local date
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

/** Compact Hebrew date range: "15–17 בדצמבר 2026", or "30 בנוב׳ – 2 בדצמ׳ 2026" across months. */
export function formatRangeHe(start: string, end: string): string {
  const [ys, ms, ds] = start.split("-").map(Number);
  const [ye, me, de] = end.split("-").map(Number);
  const month = (m: number, style: "long" | "short") =>
    new Intl.DateTimeFormat("he-IL", { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2000, m - 1, 1)));
  if (start === end) return `${ds} ב${month(ms, "long")} ${ys}`;
  if (ys === ye && ms === me) return `${ds}–${de} ב${month(ms, "long")} ${ys}`;
  if (ys === ye) return `${ds} ב${month(ms, "short")} – ${de} ב${month(me, "short")} ${ye}`;
  return `${formatDateHe(start)} – ${formatDateHe(end)}`;
}

import Link from "next/link";
import { CalendarIcon, PencilIcon } from "@/components/icons";
import { billingDays, formatRangeHe } from "@/lib/pricing";

/** Selected rental period with an edit link, or a clear prompt to choose dates. */
export function RentalStrip({ start, end, returnTo }: { start: string | null; end: string | null; returnTo: string }) {
  const href = `/dates?next=${encodeURIComponent(returnTo)}`;
  if (!start || !end) {
    return (
      <Link
        href={href}
        className="flex items-center gap-3 rounded-xl border border-dashed border-brand/70 bg-brand-tint/40 px-4 py-3 text-sm transition hover:bg-brand-tint/70"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
          <CalendarIcon className="h-5 w-5" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">בחרו תאריכי השכרה</span>
          <span className="block text-xs text-ink-soft">כדי לראות זמינות ומחיר סופי</span>
        </span>
        <span className="btn-brand btn-sm min-h-9 px-3">בחירה</span>
      </Link>
    );
  }
  const days = billingDays(start, end);
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl border border-line/70 bg-surface px-4 py-3 text-sm transition hover:border-brand/60">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-mid text-brand-deep">
        <CalendarIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {formatRangeHe(start, end)}
        </span>
        <span className="block text-xs text-muted">{days === 1 ? "יום השכרה אחד" : `${days} ימי השכרה`}</span>
      </span>
      <span className="flex items-center gap-1 text-xs font-medium text-brand-deep">
        <PencilIcon className="h-4 w-4" /> שינוי
      </span>
    </Link>
  );
}

import Link from "next/link";
import { CalendarIcon, PencilIcon } from "@/components/icons";
import { billingDays, formatDateHe } from "@/lib/pricing";

/** Shows the selected rental period with an edit link (or a prompt to choose dates). */
export function RentalStrip({ start, end, returnTo }: { start: string | null; end: string | null; returnTo: string }) {
  const href = `/dates?next=${encodeURIComponent(returnTo)}`;
  if (!start || !end) {
    return (
      <Link href={href} className="mx-4 mt-3 flex items-center gap-3 rounded-lg border border-dashed border-gold bg-gold-tint/40 px-4 py-3 text-sm">
        <CalendarIcon className="h-5 w-5 text-gold-deep" />
        <span className="flex-1 font-medium">בחרו תאריכי השכרה כדי לראות זמינות ומחיר</span>
        <span className="text-gold-deep">בחירה</span>
      </Link>
    );
  }
  return (
    <Link href={href} className="mx-4 mt-3 flex items-center gap-3 rounded-lg bg-surface-mid px-4 py-3 text-sm">
      <CalendarIcon className="h-5 w-5 text-gold-deep" />
      <span className="flex-1">
        <span className="font-semibold">
          {formatDateHe(start)} – {formatDateHe(end)}
        </span>
        <span className="text-muted"> · {billingDays(start, end)} ימי השכרה</span>
      </span>
      <PencilIcon className="h-4 w-4 text-gold-deep" />
    </Link>
  );
}

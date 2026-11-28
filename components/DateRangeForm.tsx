"use client";

import { useActionState } from "react";
import { setDates } from "@/app/actions/cart";
import { ArrowLeft, InfoIcon } from "@/components/icons";

export function DateRangeForm({
  start,
  end,
  minDate,
  next,
  submitLabel = "הצג ציוד זמין לתאריכים אלו",
}: {
  start: string | null;
  end: string | null;
  minDate: string;
  next?: string;
  submitLabel?: string;
}) {
  const [state, action, pending] = useActionState(setDates, undefined);

  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">תאריך התחלה</span>
            <input type="date" name="start" required min={minDate} defaultValue={start ?? ""} className="field px-2" />
        </label>
        <label className="block">
          <span className="label">תאריך סיום</span>
            <input type="date" name="end" required min={minDate} defaultValue={end ?? ""} className="field px-2" />
        </label>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <InfoIcon className="h-4 w-4 shrink-0" />
        החיוב לפי ימי ההשכרה בלבד, כולל הובלה ואיסוף ומע״מ
      </p>
      {state?.error && <p className="rounded-lg bg-err-soft px-3 py-2 text-sm text-err">{state.error}</p>}
      <button type="submit" className="btn-gold w-full" disabled={pending}>
        {pending ? "בודק זמינות…" : submitLabel}
        <ArrowLeft />
      </button>
    </form>
  );
}

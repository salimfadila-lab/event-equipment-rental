"use client";

import { useActionState, useState } from "react";
import { setDates } from "@/app/actions/cart";
import { ArrowLeft, InfoIcon } from "@/components/icons";

function daysBetween(a: string, b: string) {
  const ms = Date.parse(b) - Date.parse(a);
  return Number.isFinite(ms) ? Math.round(ms / 86_400_000) + 1 : 0;
}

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
  const [s, setS] = useState(start ?? "");
  const [e, setE] = useState(end ?? "");
  const days = s && e ? daysBetween(s, e) : 0;

  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">תאריך התחלה</span>
          <input
            type="date"
            name="start"
            required
            min={minDate}
            value={s}
            onChange={(ev) => {
              setS(ev.target.value);
              if (e && ev.target.value > e) setE(ev.target.value);
            }}
            className="field px-2.5"
          />
        </label>
        <label className="block">
          <span className="label">תאריך סיום</span>
          <input type="date" name="end" required min={s || minDate} value={e} onChange={(ev) => setE(ev.target.value)} className="field px-2.5" />
        </label>
      </div>

      <div className="flex min-h-6 items-center gap-2 text-sm" aria-live="polite">
        {days > 0 ? (
          <span className="chip bg-brand-tint px-3 py-1 text-sm text-brand-deep">
            {days === 1 ? "יום השכרה אחד" : `${days} ימי השכרה`}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <InfoIcon className="h-4 w-4 shrink-0" />
            החיוב לפי ימי ההשכרה בלבד — הובלה, איסוף ומע״מ כלולים
          </span>
        )}
      </div>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-err-soft px-3 py-2 text-sm text-err">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn-brand w-full text-base" disabled={pending}>
        {pending ? "בודק זמינות…" : submitLabel}
        <ArrowLeft />
      </button>
    </form>
  );
}

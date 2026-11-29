import { CheckIcon } from "@/components/icons";

const STEPS = ["תאריכים", "בחירת ציוד", "סל", "פרטים ותשלום"];

/** Order progress indicator: 0 = dates, 1 = equipment, 2 = cart, 3 = checkout. */
export function FlowSteps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-1.5 text-[11px] sm:text-xs" aria-label="שלבי ההזמנה">
      {STEPS.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-1.5" aria-current={now ? "step" : undefined}>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                done ? "bg-brand text-white" : now ? "bg-dark text-white ring-4 ring-brand/20" : "bg-surface-mid text-muted"
              }`}
            >
              {done ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={`truncate ${now ? "font-semibold text-ink" : `max-sm:sr-only ${done ? "text-brand-deep" : "text-muted"}`}`}>{s}</span>
            {i < STEPS.length - 1 && <span className={`h-px min-w-3 flex-1 ${done ? "bg-brand" : "bg-line"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

import { CheckIcon } from "@/components/icons";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/types";

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === "cancelled" || status === "pending_payment") return null;
  const idx = ORDER_STATUS_FLOW.indexOf(status);
  return (
    <ol className="flex justify-between gap-1">
      {ORDER_STATUS_FLOW.map((s, i) => {
        const done = i <= idx;
        return (
          <li key={s} className="flex flex-1 flex-col items-center gap-1 text-center">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                done ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted"
              }`}
            >
              {done ? <CheckIcon className="h-4 w-4" /> : <span className="text-xs">{i + 1}</span>}
            </span>
            <span className={`text-[10px] leading-tight ${done ? "font-semibold text-brand-deep" : "text-muted"}`}>{ORDER_STATUS_LABEL[s]}</span>
          </li>
        );
      })}
    </ol>
  );
}

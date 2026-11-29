"use client";

import { useActionState } from "react";
import type { AdminState } from "@/app/actions/admin";

type Action = (prev: AdminState | undefined, f: FormData) => Promise<AdminState>;

/** Generic admin form with inline success/error feedback. */
export function AdminForm({
  action,
  children,
  submitLabel = "שמירה",
  className,
  inline,
}: {
  action: Action;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
  inline?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className ?? (inline ? "flex flex-wrap items-end gap-2" : "space-y-3")}>
      {children}
      <div className={inline ? "flex items-center gap-2" : "flex flex-wrap items-center gap-3"}>
        <button className="btn-brand min-h-10 px-4 text-sm" disabled={pending}>
          {pending ? "שומר…" : submitLabel}
        </button>
        {state?.error && <span className="text-sm text-err">{state.error}</span>}
        {state?.message && <span className="text-sm text-ok">{state.message}</span>}
      </div>
    </form>
  );
}

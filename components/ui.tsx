import Link from "next/link";
import { CategoryArt } from "@/components/CategoryArt";
import { ArrowRight, CheckIcon, InfoIcon } from "@/components/icons";
import { COLOR_SWATCH, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus, type PaymentStatus } from "@/lib/types";

/** Sub-page app bar: back arrow (points right in RTL), title, optional actions. */
export function PageHeader({ title, back, subtitle, children }: { title: string; back?: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line/60 bg-bg/85 backdrop-blur-md md:top-16">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 md:px-6">
        {back && (
          <Link href={back} className="-ms-2 rounded-full p-2 text-ink transition hover:bg-surface-mid" aria-label="חזרה">
            <ArrowRight />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold md:text-xl">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}

export function AvailabilityBadge({ available, wanted }: { available: number | null; wanted?: number }) {
  if (available === null) return <span className="chip bg-surface-mid text-muted">בחרו תאריכים לבדיקת זמינות</span>;
  if (available <= 0) return <span className="chip bg-err-soft text-err">לא זמין בתאריכים אלו</span>;
  if (wanted !== undefined && wanted > available)
    return <span className="chip bg-err-soft text-err">זמינים רק {available} — נא לעדכן</span>;
  if (available < 10)
    return (
      <span className="chip bg-warn-soft text-warn">
        <span className="h-1.5 w-1.5 rounded-full bg-warn" />
        נותרו {available} בלבד
      </span>
    );
  return (
    <span className="chip bg-ok-soft text-ok">
      <span className="h-1.5 w-1.5 rounded-full bg-ok" />
      זמין: {available}
    </span>
  );
}

const ORDER_TONE: Record<OrderStatus, string> = {
  pending_payment: "bg-surface-mid text-muted",
  confirmed: "bg-brand-soft text-brand-deep",
  preparing: "bg-brand-tint text-brand-deep",
  delivered: "bg-ok-soft text-ok",
  awaiting_pickup: "bg-warn-soft text-warn",
  completed: "bg-dark text-white",
  cancelled: "bg-err-soft text-err",
};

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  return <span className={`chip ${ORDER_TONE[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}

export function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  const tone: Record<PaymentStatus, string> = {
    pending: "bg-surface-mid text-muted",
    paid: "bg-ok-soft text-ok",
    failed: "bg-err-soft text-err",
    refunded: "bg-warn-soft text-warn",
  };
  return <span className={`chip ${tone[status]}`}>{PAYMENT_STATUS_LABEL[status]}</span>;
}

export function Swatch({ color, size = "sm" }: { color: string | null; size?: "sm" | "md" }) {
  if (!color) return null;
  return (
    <span
      className={`inline-block shrink-0 rounded-full border border-black/10 shadow-inner ${size === "md" ? "h-5 w-5" : "h-3.5 w-3.5"}`}
      style={{ background: COLOR_SWATCH[color] ?? "#ccc" }}
      aria-hidden
    />
  );
}

/** Product photo, or a category illustration until the owner uploads one. */
export function ProductImage({ src, alt, kind, className }: { src: string | null; alt: string; kind?: string | null; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`bg-surface-mid object-cover ${className ?? ""}`} loading="lazy" />;
  }
  return <CategoryArt kind={kind} label={alt} className={className} />;
}

export function EmptyState({ title, text, action, icon }: { title: string; text?: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mx-auto my-10 max-w-sm px-6 text-center">
      {icon && <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-tint text-brand-deep">{icon}</div>}
      <p className="font-display text-2xl font-bold">{title}</p>
      {text && <p className="mt-2 text-ink-soft">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: React.ReactNode }) {
  const t = {
    info: "border-brand/30 bg-brand-tint/40 text-ink",
    error: "border-err/20 bg-err-soft text-err",
    success: "border-ok/20 bg-ok-soft text-ok",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${t}`}>
      {tone === "success" ? <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" /> : <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Shown while no database is connected: screens use the preview catalog. */
export function DemoBanner({ liveCatalog = false }: { liveCatalog?: boolean }) {
  return (
    <div className="bg-dark text-center text-xs text-white/85">
      <p className="mx-auto max-w-6xl px-4 py-2">
        <span className="font-semibold text-brand-bright">מצב תצוגה מקדימה</span> · {liveCatalog ? "הקטלוג והזמינות מגיעים ממסד הנתונים. התחברות, הזמנה ותשלום יפעלו לאחר חיבור מערכת המשתמשים." : "נתונים לדוגמה בלבד. הזמנה ותשלום יפעלו לאחר חיבור מסד הנתונים."}
      </p>
    </div>
  );
}

/** Wraps content in the page width used across the customer site. */
export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 md:px-6 ${className ?? ""}`}>{children}</div>;
}

export function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-display text-2xl font-bold md:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

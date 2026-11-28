import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { COLOR_SWATCH, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus, type PaymentStatus } from "@/lib/types";

export function PageHeader({ title, back, children }: { title: string; back?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line/50 bg-bg/90 px-4 py-3 backdrop-blur">
      {back && (
        <Link href={back} className="-ms-1 rounded-full p-2 text-ink hover:bg-surface-mid" aria-label="חזרה">
          <ArrowRight />
        </Link>
      )}
      <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
      {children}
    </header>
  );
}

export function AvailabilityBadge({ available, wanted }: { available: number | null; wanted?: number }) {
  if (available === null) return <span className="chip bg-surface-mid text-muted">בחרו תאריכים לבדיקת זמינות</span>;
  if (available <= 0) return <span className="chip bg-err-soft text-err">לא זמין בתאריכים אלו</span>;
  if (wanted !== undefined && wanted > available)
    return <span className="chip bg-err-soft text-err">זמין: {available}, נא לעדכן</span>;
  if (available < 10) return <span className="chip bg-warn-soft text-warn">מלאי נמוך: {available}</span>;
  return <span className="chip bg-ok-soft text-ok">זמין: {available}</span>;
}

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const tone: Record<OrderStatus, string> = {
    pending_payment: "bg-surface-mid text-muted",
    confirmed: "bg-gold-soft text-gold-deep",
    preparing: "bg-gold-tint text-gold-deep",
    delivered: "bg-ok-soft text-ok",
    awaiting_pickup: "bg-warn-soft text-warn",
    completed: "bg-dark text-white",
    cancelled: "bg-err-soft text-err",
  };
  return <span className={`chip ${tone[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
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

export function Swatch({ color }: { color: string | null }) {
  if (!color) return null;
  return (
    <span
      className="inline-block h-3.5 w-3.5 rounded-full border border-line"
      style={{ background: COLOR_SWATCH[color] ?? "#ccc" }}
      aria-hidden
    />
  );
}

/** Product image or an elegant placeholder. */
export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-cover ${className ?? ""}`} loading="lazy" />;
  }
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-gold-tint via-surface-mid to-surface-high text-gold-deep ${className ?? ""}`}
      aria-label={alt}
    >
      <span className="px-2 text-center text-sm font-medium opacity-70">{alt}</span>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="card mx-auto my-8 max-w-sm p-8 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="mt-2 text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className="card m-4 border border-warn/40 p-5 text-sm">
      <p className="font-semibold text-warn">המערכת עוד לא מחוברת למסד נתונים</p>
      <p className="mt-1 text-ink-soft">
        יש ליצור פרויקט Supabase, למלא את הקובץ <code dir="ltr">.env.local</code> ולהריץ את המיגרציות. ראו README.
      </p>
    </div>
  );
}

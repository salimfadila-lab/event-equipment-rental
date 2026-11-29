"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, SparkIcon, UserIcon } from "@/components/icons";

const links = [
  { href: "/", label: "בית" },
  { href: "/catalog", label: "קטלוג" },
  { href: "/account/orders", label: "ההזמנות שלי" },
  { href: "/accessibility", label: "נגישות" },
];

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="לדף הבית">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand-deep text-white shadow-[var(--shadow-brand)]">
        <SparkIcon className="h-5 w-5" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-lg font-bold">השכרת ציוד</span>
          <span className="block text-[11px] text-muted">לאירועים · הובלה ואיסוף</span>
        </span>
      )}
    </Link>
  );
}

export function SiteHeader({ cartCount, signedIn }: { cartCount: number; signedIn: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/85 backdrop-blur-md max-md:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm transition ${active(l.href) ? "bg-surface-mid font-semibold text-ink" : "text-ink-soft hover:text-ink"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <Link href="/account" className="btn-ghost btn-sm" aria-label="חשבון">
            <UserIcon className="h-4 w-4" />
            {signedIn ? "החשבון שלי" : "התחברות"}
          </Link>
          <Link href="/cart" className="btn-dark btn-sm relative" aria-label={`סל, ${cartCount} פריטים`}>
            <BagIcon className="h-4 w-4" />
            סל ההזמנה
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold">{cartCount}</span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MobileTopBar({ cartCount }: { cartCount: number }) {
  return (
    <div className="flex items-center justify-between px-4 pt-4 md:hidden">
      <Logo />
      <Link href="/cart" className="relative rounded-full p-2.5 text-ink hover:bg-surface-mid" aria-label={`סל, ${cartCount} פריטים`}>
        <BagIcon className="h-6 w-6" />
        {cartCount > 0 && (
          <span className="absolute -top-0.5 -start-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">
            {cartCount}
          </span>
        )}
      </Link>
    </div>
  );
}

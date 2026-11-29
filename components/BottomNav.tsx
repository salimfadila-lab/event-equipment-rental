"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, GridIcon, HomeIcon, ReceiptIcon, UserIcon } from "@/components/icons";

const items = [
  { href: "/", label: "בית", Icon: HomeIcon },
  { href: "/catalog", label: "קטלוג", Icon: GridIcon },
  { href: "/cart", label: "סל", Icon: BagIcon },
  { href: "/account/orders", label: "הזמנות", Icon: ReceiptIcon },
  { href: "/account", label: "חשבון", Icon: UserIcon },
];

/** Pages with their own sticky action bar hide the tab bar to keep one clear primary action. */
const HIDDEN_ON = ["/product/", "/checkout", "/dates"];

export function BottomNav({ cartCount }: { cartCount: number }) {
  const path = usePathname();
  if (HIDDEN_ON.some((p) => path.startsWith(p))) return null;

  const isActive = (href: string) =>
    href === "/" ? path === "/" : href === "/account" ? path === "/account" : path.startsWith(href);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(35,20,23,0.05)] backdrop-blur md:hidden" aria-label="ניווט ראשי">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] transition ${active ? "font-semibold text-brand-deep" : "text-muted"}`}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" />}
                <span className="relative">
                  <Icon className="h-6 w-6" />
                  {href === "/cart" && cartCount > 0 && (
                    <span className="absolute -top-1.5 -start-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                      {cartCount}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}


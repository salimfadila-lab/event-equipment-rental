"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, GridIcon, HomeIcon, ReceiptIcon, UserIcon } from "@/components/icons";

const items = [
  { href: "/", label: "בית", Icon: HomeIcon },
  { href: "/catalog", label: "קטלוג", Icon: GridIcon },
  { href: "/cart", label: "סל", Icon: BagIcon },
  { href: "/account/orders", label: "ההזמנות שלי", Icon: ReceiptIcon },
  { href: "/account", label: "חשבון", Icon: UserIcon },
];

export function BottomNav({ cartCount }: { cartCount: number }) {
  const path = usePathname();
  const isActive = (href: string) =>
    href === "/" ? path === "/" : href === "/account" ? path === "/account" : path.startsWith(href);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/60 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "font-semibold text-gold-deep" : "text-muted"}`}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" />
                  {href === "/cart" && cartCount > 0 && (
                    <span className="absolute -top-1.5 -start-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-white">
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

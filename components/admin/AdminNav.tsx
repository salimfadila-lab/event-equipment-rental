"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoxIcon, CalendarIcon, CashIcon, ChartIcon, GridIcon, LayersIcon, ReceiptIcon, SettingsIcon } from "@/components/icons";

const links = [
  { href: "/admin", label: "לוח בקרה", Icon: ChartIcon },
  { href: "/admin/orders", label: "הזמנות", Icon: ReceiptIcon },
  { href: "/admin/products", label: "מוצרים", Icon: BoxIcon },
  { href: "/admin/categories", label: "קטגוריות", Icon: GridIcon },
  { href: "/admin/inventory", label: "מלאי", Icon: LayersIcon },
  { href: "/admin/availability", label: "לוח זמינות", Icon: CalendarIcon },
  { href: "/admin/payments", label: "תשלומים", Icon: CashIcon },
  { href: "/admin/settings", label: "הגדרות", Icon: SettingsIcon },
];

export function AdminNav() {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {links.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
            active(href) ? "bg-brand font-semibold text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon className="h-5 w-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

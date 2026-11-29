import Link from "next/link";
import { OrderStatusChip, PaymentStatusChip } from "@/components/ui";
import type { AdminOrder } from "@/lib/admin";
import { formatDateHe, formatILS } from "@/lib/pricing";

export function OrdersTable({ orders }: { orders: AdminOrder[] }) {
  if (!orders.length) return <p className="text-sm text-muted">אין הזמנות</p>;
  return (
    <table className="w-full min-w-[720px] text-sm">
      <thead className="text-xs text-ink-soft">
        <tr className="border-b border-line">
          <th className="p-2 text-start font-medium">מס׳</th>
          <th className="p-2 text-start font-medium">לקוח</th>
          <th className="p-2 text-start font-medium">תאריכים</th>
          <th className="p-2 text-start font-medium">עיר</th>
          <th className="p-2 text-start font-medium">סכום</th>
          <th className="p-2 text-start font-medium">תשלום</th>
          <th className="p-2 text-start font-medium">סטטוס</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line/50">
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-surface-low">
            <td className="p-2">
              <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-deep">
                #{o.order_number}
              </Link>
            </td>
            <td className="p-2">
              {o.customer?.full_name}
              <span className="block text-xs text-muted" dir="ltr">
                {o.customer?.phone}
              </span>
            </td>
            <td className="p-2">
              {formatDateHe(o.start_date)} – {formatDateHe(o.end_date)}
            </td>
            <td className="p-2">{o.city}</td>
            <td className="p-2 font-medium">{formatILS(Number(o.total))}</td>
            <td className="p-2">
              <PaymentStatusChip status={o.payment_status} />
            </td>
            <td className="p-2">
              <OrderStatusChip status={o.order_status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

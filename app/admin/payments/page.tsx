import Link from "next/link";
import { PaymentStatusChip } from "@/components/ui";
import { formatILS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import type { PaymentStatus } from "@/lib/types";

export default async function PaymentsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("payments")
    .select("*, order:orders(id, order_number, customer:profiles(full_name))")
    .order("created_at", { ascending: false })
    .limit(200);
  type Row = {
    id: string;
    amount: number;
    installments: number;
    provider: string;
    provider_txn_id: string | null;
    status: PaymentStatus;
    created_at: string;
    order: { id: string; order_number: number; customer: { full_name: string } | null } | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  const paidTotal = rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">מעקב תשלומים</h1>
      <div className="card inline-block p-4">
        <p className="text-sm text-muted">סה״כ תשלומים שאושרו (200 האחרונים)</p>
        <p className="text-2xl font-bold text-brand-deep">{formatILS(paidTotal)}</p>
      </div>
      <div className="card overflow-x-auto p-4">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-xs text-ink-soft">
            <tr className="border-b border-line">
              <th className="p-2 text-start font-medium">תאריך</th>
              <th className="p-2 text-start font-medium">הזמנה</th>
              <th className="p-2 text-start font-medium">לקוח</th>
              <th className="p-2 text-start font-medium">סכום</th>
              <th className="p-2 text-start font-medium">תשלומים</th>
              <th className="p-2 text-start font-medium">ספק / אסמכתא</th>
              <th className="p-2 text-start font-medium">סטטוס</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-2">{new Date(r.created_at).toLocaleString("he-IL")}</td>
                <td className="p-2">
                  {r.order && (
                    <Link href={`/admin/orders/${r.order.id}`} className="text-brand-deep">
                      #{r.order.order_number}
                    </Link>
                  )}
                </td>
                <td className="p-2">{r.order?.customer?.full_name}</td>
                <td className="p-2 font-medium">{formatILS(Number(r.amount))}</td>
                <td className="p-2">{r.installments}</td>
                <td className="p-2 text-xs text-muted" dir="ltr">
                  {r.provider} · {r.provider_txn_id}
                </td>
                <td className="p-2">
                  <PaymentStatusChip status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-sm text-muted">אין תשלומים עדיין</p>}
      </div>
    </div>
  );
}

import Link from "next/link";
import { setStock } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin/Forms";
import { getAllVariants } from "@/lib/admin";
import { addDays, formatDateHe, todayIso } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const from = sp.from ?? addDays(todayIso(), 1);
  const to = sp.to && sp.to >= from ? sp.to : addDays(from, 6);
  const supabase = await createClient();
  const variants = await getAllVariants();

  const { data: avail } = variants.length
    ? await supabase.rpc("get_availability", { p_variant_ids: variants.map((v) => v.id), p_start: from, p_end: to })
    : { data: [] };
  const byId = new Map(((avail ?? []) as { variant_id: string; used: number; available: number }[]).map((a) => [a.variant_id, a]));

  // future orders using each variant
  const { data: future } = await supabase
    .from("inventory_allocations")
    .select("variant_id, qty, block_start, block_end, order:orders(id, order_number, order_status, hold_expires_at)")
    .gte("block_end", todayIso())
    .order("block_start");
  type Alloc = { variant_id: string; qty: number; block_start: string; order: { id: string; order_number: number; order_status: string } | null };
  const allocs = ((future ?? []) as unknown as Alloc[]).filter((a) => a.order && a.order.order_status !== "cancelled");

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">ניהול מלאי</h1>
      <form className="card flex flex-wrap items-end gap-3 p-4">
        <label>
          <span className="label">תחילת השכרה</span>
          <input type="date" name="from" defaultValue={from} className="field" />
        </label>
        <label>
          <span className="label">סיום השכרה</span>
          <input type="date" name="to" defaultValue={to} className="field" />
        </label>
        <button className="btn-brand min-h-10 text-sm">הצגה</button>
        <p className="text-xs text-muted">
          הזמינות מחושבת לתקופה {formatDateHe(addDays(from, -1))} – {formatDateHe(addDays(to, 1))} (כולל יום חסימה לפני ואחרי)
        </p>
      </form>

      <div className="card overflow-x-auto p-4">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="text-xs text-ink-soft">
            <tr className="border-b border-line">
              <th className="p-2 text-start font-medium">מוצר</th>
              <th className="p-2 text-start font-medium">כמות כוללת</th>
              <th className="p-2 text-start font-medium">מוקצה בתקופה (שיא)</th>
              <th className="p-2 text-start font-medium">זמין להשכרה</th>
              <th className="p-2 text-start font-medium">הזמנות עתידיות</th>
              <th className="p-2 text-start font-medium">עדכון מלאי כולל</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {variants.map((v) => {
              const a = byId.get(v.id);
              const orders = allocs.filter((x) => x.variant_id === v.id);
              return (
                <tr key={v.id} className="align-top">
                  <td className="p-2">
                    <Link href={`/admin/products/${v.productId}`} className="font-medium hover:text-brand-deep">
                      {v.productName}
                    </Link>
                    {v.label && <span className="block text-xs text-muted">{v.label}</span>}
                  </td>
                  <td className="p-2">{v.total}</td>
                  <td className="p-2">{a?.used ?? 0}</td>
                  <td className="p-2">
                    <span className={`chip ${(a?.available ?? 0) <= 0 ? "bg-err-soft text-err" : "bg-ok-soft text-ok"}`}>{a?.available ?? 0}</span>
                  </td>
                  <td className="p-2 text-xs">
                    {orders.length === 0 ? (
                      <span className="text-muted">—</span>
                    ) : (
                      <ul className="space-y-0.5">
                        {orders.slice(0, 4).map((o, i) => (
                          <li key={i}>
                            <Link href={`/admin/orders/${o.order!.id}`} className="text-brand-deep">
                              #{o.order!.order_number}
                            </Link>{" "}
                            · {o.qty} · {formatDateHe(o.block_start)}
                          </li>
                        ))}
                        {orders.length > 4 && <li className="text-muted">ועוד {orders.length - 4}</li>}
                      </ul>
                    )}
                  </td>
                  <td className="p-2">
                    <AdminForm action={setStock} inline submitLabel="עדכון">
                      <input type="hidden" name="variant_id" value={v.id} />
                      <input name="total_stock" type="number" min={0} defaultValue={v.total} className="field w-24" />
                    </AdminForm>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

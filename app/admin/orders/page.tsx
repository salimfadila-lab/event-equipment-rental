import { OrdersTable } from "@/components/admin/OrdersTable";
import { ORDER_SELECT, visibleOrdersFilter, type AdminOrder } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/types";

interface Search {
  q?: string;
  status?: string;
  from?: string;
  to?: string;
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("orders").select(ORDER_SELECT).or(visibleOrdersFilter()).order("start_date", { ascending: false }).limit(200);

  if (sp.status && sp.status in ORDER_STATUS_LABEL) query = query.eq("order_status", sp.status as OrderStatus);
  // date filter: orders whose rental period overlaps [from, to]
  if (sp.from) query = query.gte("end_date", sp.from);
  if (sp.to) query = query.lte("start_date", sp.to);

  const q = (sp.q ?? "").trim();
  if (q) {
    if (/^\d+$/.test(q)) {
      query = query.eq("order_number", Number(q));
    } else {
      // match customer by name / phone / email
      const like = `%${q.replace(/[%_,()]/g, "")}%`;
      const { data: customers } = await supabase
        .from("profiles")
        .select("id")
        .or(`full_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`)
        .limit(100);
      const ids = (customers ?? []).map((c) => c.id);
      query = query.in("customer_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    }
  }

  const { data } = await query;
  const orders = (data ?? []) as AdminOrder[];

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">הזמנות</h1>
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="lg:col-span-2">
          <span className="label">חיפוש (מס׳ הזמנה, שם, טלפון, דוא״ל)</span>
          <input name="q" defaultValue={sp.q} className="field" />
        </label>
        <label>
          <span className="label">סטטוס</span>
          <select name="status" defaultValue={sp.status ?? ""} className="field">
            <option value="">הכל</option>
            {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">מתאריך</span>
          <input type="date" name="from" defaultValue={sp.from} className="field" />
        </label>
        <label>
          <span className="label">עד תאריך</span>
          <input type="date" name="to" defaultValue={sp.to} className="field" />
        </label>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
          <button className="btn-brand min-h-10 text-sm">סינון</button>
          <a href="/admin/orders" className="btn-ghost min-h-10 text-sm">
            ניקוי
          </a>
          <span className="ms-auto self-center text-sm text-muted">{orders.length} הזמנות</span>
        </div>
      </form>
      <div className="card overflow-x-auto p-4">
        <OrdersTable orders={orders} />
      </div>
    </div>
  );
}

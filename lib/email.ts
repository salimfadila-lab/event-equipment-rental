import "server-only";
import { sql } from "@/lib/db";
import { formatDateHe, formatILS } from "@/lib/pricing";

/**
 * Sends the order confirmation email via Resend when RESEND_API_KEY is set;
 * otherwise logs it (development).
 */
export async function sendOrderConfirmation(orderId: string) {
  const [order] = await sql<{
    order_number: number; start_date: string; end_date: string; billing_days: number; street: string; house_no: string;
    city: string; total: number; installments: number; customer: { full_name: string; email: string } | null;
    items: { item_name: string; qty: number; line_total: number }[];
  }>(
    `select o.order_number, o.start_date, o.end_date, o.billing_days, o.street, o.house_no, o.city, o.total, o.installments,
            json_build_object('full_name', p.full_name, 'email', p.email) as customer,
            coalesce((select json_agg(json_build_object('item_name', i.item_name, 'qty', i.qty, 'line_total', i.line_total))
                        from order_items i where i.order_id = o.id), '[]') as items
       from orders o join profiles p on p.id = o.customer_id
      where o.id = $1`,
    [orderId],
  );
  if (!order?.customer?.email) return;

  const rows = order.items
    .map((i) => `<tr><td>${esc(i.item_name)}</td><td>${i.qty}</td><td>${formatILS(Number(i.line_total))}</td></tr>`)
    .join("");

  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
    <h2>תודה ${esc(order.customer.full_name)}! ההזמנה התקבלה</h2>
    <p>מספר הזמנה: <b>#${order.order_number}</b></p>
    <p>תקופת השכרה: ${formatDateHe(order.start_date)} – ${formatDateHe(order.end_date)} (${order.billing_days} ימים)</p>
    <p>כתובת אספקה: ${esc(order.street)} ${esc(order.house_no)}, ${esc(order.city)}</p>
    <table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>פריט</th><th>כמות</th><th>סה״כ</th></tr>${rows}</table>
    <p><b>סה״כ ששולם: ${formatILS(Number(order.total))}</b> (${order.installments} תשלומים, כולל הובלה ואיסוף)</p>
  </div>`;
  const subject = `אישור הזמנה #${order.order_number}`;

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] to=${order.customer.email} subject=${subject}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "orders@example.com",
      to: order.customer.email,
      subject,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}`);
}

function esc(s: string) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

"use server";

import { redirect } from "next/navigation";
import { readCart, writeCart } from "@/lib/cart";
import { createClient } from "@/lib/supabase/server";
import { getPaymentProvider } from "@/lib/payments/provider";
import { isDemo } from "@/lib/catalog";

export interface PlaceOrderState {
  error?: string;
  fields?: Record<string, string>;
}

const ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "יש להתחבר כדי להשלים הזמנה",
  INVALID_DATES: "תאריכי ההשכרה אינם תקינים. נא לבחור תאריכים מחדש.",
  INVALID_INSTALLMENTS: "מספר התשלומים אינו תקין",
  INVALID_ADDRESS: "יש למלא עיר, רחוב ומספר בית",
  EMPTY_ORDER: "הסל ריק",
};

function mapError(message: string): string {
  if (message.startsWith("INSUFFICIENT_STOCK")) {
    const avail = message.split(":")[2];
    return `אחד הפריטים אינו זמין בכמות שבחרתם (זמין: ${avail}). חזרו לסל ועדכנו את הכמות.`;
  }
  if (message.startsWith("VARIANT_UNAVAILABLE")) return "אחד הפריטים בסל אינו זמין עוד להשכרה. נא להסיר אותו מהסל.";
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  return key ? ERRORS[key] : "אירעה שגיאה ביצירת ההזמנה. נסו שוב.";
}

export async function placeOrder(_prev: PlaceOrderState | undefined, form: FormData): Promise<PlaceOrderState> {
  const fields = {
    city: String(form.get("city") ?? "").trim(),
    street: String(form.get("street") ?? "").trim(),
    house_no: String(form.get("house_no") ?? "").trim(),
    venue_name: String(form.get("venue_name") ?? "").trim(),
    directions: String(form.get("directions") ?? "").trim(),
    installments: String(form.get("installments") ?? "1"),
  };
  const key = String(form.get("idempotency_key") ?? "");

  if (!fields.city || !fields.street || !fields.house_no) return { error: ERRORS.INVALID_ADDRESS, fields };
  if (form.get("accept_policy") !== "on") return { error: "יש לאשר את מדיניות הביטולים", fields };
  if (!/^[0-9a-f-]{36}$/i.test(key)) return { error: "פג תוקף הטופס. רעננו את העמוד.", fields };

  if (isDemo()) return { error: "מצב תצוגה מקדימה: ההזמנה תפעל לאחר חיבור מסד הנתונים.", fields };

  const cart = await readCart();
  if (!cart.start || !cart.end || cart.items.length === 0) return { error: "הסל ריק או שחסרים תאריכים", fields };

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("create_order_with_hold", {
    p_start: cart.start,
    p_end: cart.end,
    p_items: cart.items.map((i) => ({ variant_id: i.variantId, qty: i.qty })),
    p_address: {
      city: fields.city,
      street: fields.street,
      house_no: fields.house_no,
      venue_name: fields.venue_name,
      directions: fields.directions,
    },
    p_installments: Number(fields.installments),
    p_idempotency_key: key,
  });

  if (error || !orderId) return { error: mapError(error?.message ?? ""), fields };

  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, total, installments, payment_status")
    .eq("id", orderId)
    .single();
  if (!order) return { error: "ההזמנה לא נמצאה", fields };
  if (order.payment_status === "paid") redirect(`/checkout/success?order=${order.id}`);

  const url = await getPaymentProvider().createCheckout({
    id: order.id,
    orderNumber: order.order_number,
    amount: Number(order.total),
    installments: order.installments,
  });
  redirect(url);
}

/** "Order again": copy a previous order's items into the cart (prices/availability re-checked in cart). */
export async function reorder(orderId: string) {
  const supabase = await createClient();
  const { data: items } = await supabase.from("order_items").select("variant_id, qty").eq("order_id", orderId);
  if (!items?.length) return;
  await writeCart({ start: null, end: null, items: items.map((i) => ({ variantId: i.variant_id, qty: i.qty })) });
  redirect("/dates?next=/cart");
}

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "preparing"
  | "delivered"
  | "awaiting_pickup"
  | "completed"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "ממתינה לתשלום",
  confirmed: "אושרה",
  preparing: "בהכנה",
  delivered: "נמסרה ללקוח",
  awaiting_pickup: "ממתינה לאיסוף",
  completed: "הוחזרה והושלמה",
  cancelled: "בוטלה",
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "confirmed",
  "preparing",
  "delivered",
  "awaiting_pickup",
  "completed",
];

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "ממתין",
  paid: "שולם",
  failed: "נכשל",
  refunded: "הוחזר",
};

export interface Category {
  id: string;
  slug: string;
  name: string;
  image_url: string | null;
  sort: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  description: string;
  image_url: string | null;
  base_daily_price: number;
  unit_label: string;
  attributes: Record<string, string>;
  sort: number;
  is_active: boolean;
}

export interface Variant {
  id: string;
  product_id: string;
  color: string | null;
  size_or_type: string | null;
  image_url: string | null;
  daily_price: number | null;
  total_stock: number;
  sort: number;
  is_active: boolean;
}

export interface Order {
  id: string;
  order_number: number;
  customer_id: string;
  start_date: string;
  end_date: string;
  block_start: string;
  block_end: string;
  billing_days: number;
  city: string;
  street: string;
  house_no: string;
  venue_name: string;
  directions: string;
  total: number;
  installments: number;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  hold_expires_at: string | null;
  confirmed_at: string | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  variant_id: string;
  item_name: string;
  qty: number;
  unit_daily_price: number;
  billing_days: number;
  line_total: number;
}

export function variantLabel(v: Pick<Variant, "color" | "size_or_type">): string {
  return [v.size_or_type, v.color].filter(Boolean).join(" · ");
}

export function effectivePrice(product: Pick<Product, "base_daily_price">, v: Pick<Variant, "daily_price">): number {
  return Number(v.daily_price ?? product.base_daily_price);
}

/** Map well-known Hebrew color names to swatches for the UI. */
export const COLOR_SWATCH: Record<string, string> = {
  שחור: "#1d1b18",
  לבן: "#ffffff",
  זהב: "#c9a24a",
  אפור: "#9a958f",
  "כחול כהה": "#1f2f56",
};

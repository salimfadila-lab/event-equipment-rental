"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readCart, writeCart } from "@/lib/cart";
import { todayIso, validateRentalDates } from "@/lib/pricing";

export async function setDates(_prev: { error?: string } | undefined, form: FormData) {
  const start = String(form.get("start") ?? "");
  const end = String(form.get("end") ?? "");
  const err = validateRentalDates(start, end, todayIso());
  if (err) return { error: err };
  const cart = await readCart();
  await writeCart({ ...cart, start, end });
  revalidatePath("/", "layout");
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") ? next : "/catalog");
}

export async function addToCart(variantId: string, qty: number) {
  if (!Number.isInteger(qty) || qty < 1) return { error: "כמות לא תקינה" };
  const cart = await readCart();
  const existing = cart.items.find((i) => i.variantId === variantId);
  if (existing) existing.qty = qty;
  else cart.items.push({ variantId, qty });
  await writeCart(cart);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateQty(variantId: string, qty: number) {
  const cart = await readCart();
  cart.items = cart.items
    .map((i) => (i.variantId === variantId ? { ...i, qty: Math.max(0, Math.floor(qty)) } : i))
    .filter((i) => i.qty > 0);
  await writeCart(cart);
  revalidatePath("/", "layout");
}

export async function removeItem(variantId: string) {
  const cart = await readCart();
  cart.items = cart.items.filter((i) => i.variantId !== variantId);
  await writeCart(cart);
  revalidatePath("/", "layout");
}

export async function clearCart() {
  const cart = await readCart();
  await writeCart({ ...cart, items: [] });
}

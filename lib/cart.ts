import "server-only";
import { cookies } from "next/headers";

/** Cart lives in an httpOnly cookie so server components can price and check it. */
export interface Cart {
  start: string | null;
  end: string | null;
  items: { variantId: string; qty: number }[];
}

const COOKIE = "cart_v1";
const UUID = /^[0-9a-f-]{36}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function readCart(): Promise<Cart> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return { start: null, end: null, items: [] };
  try {
    const parsed = JSON.parse(raw) as { s?: string; e?: string; i?: [string, number][] };
    return {
      start: parsed.s && ISO.test(parsed.s) ? parsed.s : null,
      end: parsed.e && ISO.test(parsed.e) ? parsed.e : null,
      items: (parsed.i ?? [])
        .filter(([id, q]) => UUID.test(id) && Number.isInteger(q) && q > 0)
        .map(([variantId, qty]) => ({ variantId, qty })),
    };
  } catch {
    return { start: null, end: null, items: [] };
  }
}

export async function writeCart(cart: Cart) {
  const value = JSON.stringify({
    s: cart.start ?? undefined,
    e: cart.end ?? undefined,
    i: cart.items.map((it) => [it.variantId, it.qty]),
  });
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function cartCount(cart: Cart): number {
  return cart.items.length;
}

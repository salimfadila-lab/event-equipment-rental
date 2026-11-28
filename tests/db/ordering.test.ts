/**
 * Integration tests against the real Supabase project (spec §14 acceptance criteria).
 * Skipped automatically unless .env.local has the Supabase keys.
 * Creates its own test category/product/users and deletes them afterwards.
 */
import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(URL && ANON && SERVICE);

const d = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

describe.skipIf(!enabled)("ordering & availability (database)", () => {
  let admin: SupabaseClient;
  let alice: SupabaseClient;
  let bob: SupabaseClient;
  let staff: SupabaseClient;
  const userIds: string[] = [];
  let categoryId: string;
  let productId: string;
  let variantId: string; // 500 "white chairs"
  const tag = randomUUID().slice(0, 8);

  async function makeUser(role: "customer" | "admin") {
    const email = `test-${tag}-${randomUUID().slice(0, 6)}@example.com`;
    const password = `Pw-${randomUUID()}`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Test", phone: "0500000000" } });
    if (error) throw error;
    userIds.push(data.user.id);
    if (role === "admin") await admin.from("profiles").update({ role: "admin" }).eq("id", data.user.id);
    const c = createClient(URL!, ANON!, { auth: { persistSession: false } });
    const { error: e2 } = await c.auth.signInWithPassword({ email, password });
    if (e2) throw e2;
    return c;
  }

  const address = { city: "תל אביב", street: "הרצל", house_no: "1" };
  const order = (c: SupabaseClient, start: string, end: string, qty: number, key = randomUUID()) =>
    c.rpc("create_order_with_hold", {
      p_start: start,
      p_end: end,
      p_items: [{ variant_id: variantId, qty }],
      p_address: address,
      p_installments: 3,
      p_idempotency_key: key,
    });
  const available = async (start: string, end: string) => {
    const { data, error } = await admin.rpc("get_availability", { p_variant_ids: [variantId], p_start: start, p_end: end });
    if (error) throw error;
    return (data as { available: number }[])[0].available;
  };
  const pay = async (orderId: string) => {
    const { data: o } = await admin.from("orders").select("total").eq("id", orderId).single();
    return admin.rpc("confirm_payment", { p_order_id: orderId, p_provider: "test", p_txn_id: randomUUID(), p_amount: o!.total, p_raw: {} });
  };

  beforeAll(async () => {
    admin = createClient(URL!, SERVICE!, { auth: { persistSession: false } });
    const { data: cat } = await admin.from("categories").insert({ slug: `test-${tag}`, name: "TEST", is_active: true, sort: 999 }).select("id").single();
    categoryId = cat!.id;
    const { data: prod } = await admin
      .from("products")
      .insert({ category_id: categoryId, name: "TEST chair", base_daily_price: 5, unit_label: "כיסא" })
      .select("id")
      .single();
    productId = prod!.id;
    const { data: v } = await admin.from("product_variants").insert({ product_id: productId, color: "לבן", total_stock: 500 }).select("id").single();
    variantId = v!.id;
    [alice, bob, staff] = await Promise.all([makeUser("customer"), makeUser("customer"), makeUser("admin")]);
  });

  afterAll(async () => {
    if (!admin) return;
    const { data: orders } = await admin.from("order_items").select("order_id").eq("variant_id", variantId);
    const ids = [...new Set((orders ?? []).map((o) => o.order_id))];
    if (ids.length) {
      await admin.from("payments").delete().in("order_id", ids);
      await admin.from("orders").delete().in("id", ids);
    }
    await admin.from("product_variants").delete().eq("product_id", productId);
    await admin.from("products").delete().eq("id", productId);
    await admin.from("categories").delete().eq("id", categoryId);
    for (const id of userIds) await admin.auth.admin.deleteUser(id);
  });

  it("prices 100 × 5 ₪ × 3 days = 1,500 ₪ and blocks one day each side", async () => {
    const { data: id, error } = await order(alice, d(40), d(42), 100);
    expect(error).toBeNull();
    const { data: o } = await admin.from("orders").select("*").eq("id", id).single();
    expect(Number(o!.total)).toBe(1500);
    expect(o!.billing_days).toBe(3);
    expect(o!.block_start).toBe(d(39));
    expect(o!.block_end).toBe(d(43));
    await pay(id as string);
    // buffer days are blocked, the days around them are not
    expect(await available(d(38), d(38))).toBe(400); // block of a 1-day rental on d38 = d37..d39 → overlaps d39
    expect(await available(d(44), d(44))).toBe(400); // d43..d45 overlaps d43
    expect(await available(d(45), d(45))).toBe(500);
  });

  it("existing 200 on overlapping dates leaves 300 available (spec §5.3)", async () => {
    const { data: id } = await order(alice, d(60), d(62), 200);
    await pay(id as string);
    expect(await available(d(61), d(61))).toBe(300);
    const { error } = await order(bob, d(61), d(63), 301);
    expect(error?.message).toContain("INSUFFICIENT_STOCK");
  });

  it("concurrent orders for 300 + 300 of 500 → exactly one succeeds", async () => {
    const [a, b] = await Promise.all([order(alice, d(80), d(81), 300), order(bob, d(80), d(81), 300)]);
    const ok = [a, b].filter((r) => !r.error);
    expect(ok).toHaveLength(1);
    expect([a, b].find((r) => r.error)?.error?.message).toContain("INSUFFICIENT_STOCK");
  });

  it("same idempotency key twice → one order", async () => {
    const key = randomUUID();
    const r1 = await order(alice, d(100), d(100), 1, key);
    const r2 = await order(alice, d(100), d(100), 1, key);
    expect(r1.data).toBe(r2.data);
  });

  it("price change does not affect an existing order", async () => {
    const { data: id } = await order(alice, d(120), d(120), 10);
    await admin.from("products").update({ base_daily_price: 9 }).eq("id", productId);
    const { data: o } = await admin.from("orders").select("total").eq("id", id).single();
    expect(Number(o!.total)).toBe(50);
    await admin.from("products").update({ base_daily_price: 5 }).eq("id", productId);
  });

  it("expired hold no longer counts toward availability", async () => {
    const { data: id } = await order(alice, d(140), d(140), 450);
    expect(await available(d(140), d(140))).toBe(50);
    await admin.from("orders").update({ hold_expires_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", id);
    expect(await available(d(140), d(140))).toBe(500);
  });

  it("customer cannot confirm payment or read other customers' orders", async () => {
    const { data: id } = await order(alice, d(160), d(160), 1);
    const { error } = await alice.rpc("confirm_payment", { p_order_id: id, p_provider: "x", p_txn_id: "x", p_amount: 5, p_raw: {} });
    expect(error).not.toBeNull();
    const { data } = await bob.from("orders").select("id").eq("id", id);
    expect(data).toEqual([]);
  });

  it("stock cannot be reduced below future allocations", async () => {
    const { error } = await staff.rpc("set_variant_stock", { p_variant_id: variantId, p_new_total: 100 });
    expect(error?.message).toContain("STOCK_BELOW_ALLOCATED");
    const { error: custErr } = await alice.rpc("set_variant_stock", { p_variant_id: variantId, p_new_total: 1000 });
    expect(custErr?.message).toContain("FORBIDDEN");
  });

  it("cancelling an order releases its stock", async () => {
    const { data: id } = await order(alice, d(180), d(180), 500);
    await pay(id as string);
    expect(await available(d(180), d(180))).toBe(0);
    const { error } = await staff.rpc("admin_set_order_status", { p_order_id: id, p_status: "cancelled" });
    expect(error).toBeNull();
    expect(await available(d(180), d(180))).toBe(500);
  });
});

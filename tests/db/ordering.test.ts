/**
 * Integration tests against the real Neon branch (spec §14 acceptance criteria).
 * Customers are real Neon Auth users; their queries go through the Neon Data API with their JWT, so
 * row-level security applies. "admin" is the database owner (what the server uses for payments).
 * Skipped automatically unless .env.local has the Neon Auth, Data API and Postgres variables.
 * Creates its own test category/product/users and deletes them afterwards.
 */
import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { PostgrestClient } from "@supabase/postgrest-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });
const AUTH = process.env.NEON_AUTH_BASE_URL;
const DATA_API = process.env.NEON_DATA_API_URL;
const DB = process.env.DATABASE_URL;
const enabled = Boolean(AUTH && DATA_API && DB);

const d = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

describe.skipIf(!enabled)("ordering & availability (database)", () => {
  let pool: Pool;
  let alice: PostgrestClient;
  let bob: PostgrestClient;
  let staff: PostgrestClient;
  const userIds: string[] = [];
  let categoryId: string;
  let productId: string;
  let variantId: string; // 500 "white chairs"
  const tag = randomUUID().slice(0, 8);
  const q = async <T = Record<string, unknown>>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as T[];

  async function makeUser(role: "customer" | "admin") {
    const email = `test-${tag}-${randomUUID().slice(0, 6)}@example.com`;
    const headers = { "content-type": "application/json", origin: "http://localhost:3000" };
    const res = await fetch(`${AUTH}/sign-up/email`, { method: "POST", headers, body: JSON.stringify({ email, password: `Pw-${randomUUID()}`, name: "Test" }) });
    if (!res.ok) throw new Error(`sign-up failed: ${res.status} ${await res.text()}`);
    const { user } = (await res.json()) as { user: { id: string } };
    userIds.push(user.id);
    await q("insert into profiles(id, full_name, phone, email, role) values ($1, 'Test', '0500000000', $2, $3)", [user.id, email, role]);
    const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const t = await fetch(`${AUTH}/token`, { headers: { cookie, origin: "http://localhost:3000" } });
    const { token } = (await t.json()) as { token: string };
    return new PostgrestClient(DATA_API!, { headers: { Authorization: `Bearer ${token}` } });
  }

  const address = { city: "תל אביב", street: "הרצל", house_no: "1" };
  const order = (c: PostgrestClient, start: string, end: string, qty: number, key = randomUUID()) =>
    c.rpc("create_order_with_hold", {
      p_start: start,
      p_end: end,
      p_items: [{ variant_id: variantId, qty }],
      p_address: address,
      p_installments: 3,
      p_idempotency_key: key,
    });
  const available = async (start: string, end: string) =>
    (await q<{ available: number }>("select available from get_availability($1::uuid[], $2, $3)", [[variantId], start, end]))[0].available;
  const pay = async (orderId: string) => {
    const [o] = await q<{ total: string }>("select total from orders where id = $1", [orderId]);
    return q("select confirm_payment($1, 'test', $2, $3, '{}')", [orderId, randomUUID(), o.total]);
  };
  const getOrder = async (id: unknown) => (await q<Record<string, unknown>>("select total, billing_days, block_start::text, block_end::text from orders where id = $1", [id]))[0];

  beforeAll(async () => {
    pool = new Pool({ connectionString: DB });
    [{ id: categoryId }] = await q<{ id: string }>("insert into categories(slug, name, is_active, sort) values ($1, 'TEST', true, 999) returning id", [`test-${tag}`]);
    [{ id: productId }] = await q<{ id: string }>(
      "insert into products(category_id, name, base_daily_price, unit_label) values ($1, 'TEST chair', 5, 'כיסא') returning id",
      [categoryId],
    );
    [{ id: variantId }] = await q<{ id: string }>("insert into product_variants(product_id, color, total_stock) values ($1, 'לבן', 500) returning id", [productId]);
    [alice, bob, staff] = await Promise.all([makeUser("customer"), makeUser("customer"), makeUser("admin")]);
  });

  afterAll(async () => {
    if (!pool) return;
    await q("delete from orders where id in (select order_id from order_items where variant_id = $1)", [variantId]);
    await q("delete from product_variants where product_id = $1", [productId]);
    await q("delete from products where id = $1", [productId]);
    await q("delete from categories where id = $1", [categoryId]);
    await q("delete from audit_log where entity_id in ($1, $2, $3)", [categoryId, productId, variantId]);
    if (userIds.length) await q("delete from neon_auth.\"user\" where id = any($1::uuid[])", [userIds]); // profiles cascade
    await pool.end();
  });

  it("prices 100 × 5 ₪ × 3 days = 1,500 ₪ and blocks one day each side", async () => {
    const { data: id, error } = await order(alice, d(40), d(42), 100);
    expect(error).toBeNull();
    const o = await getOrder(id);
    expect(Number(o.total)).toBe(1500);
    expect(o.billing_days).toBe(3);
    expect(o.block_start).toBe(d(39));
    expect(o.block_end).toBe(d(43));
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
    await q("update products set base_daily_price = 9 where id = $1", [productId]);
    expect(Number((await getOrder(id)).total)).toBe(50);
    await q("update products set base_daily_price = 5 where id = $1", [productId]);
  });

  it("expired hold no longer counts toward availability", async () => {
    const { data: id } = await order(alice, d(140), d(140), 450);
    expect(await available(d(140), d(140))).toBe(50);
    await q("update orders set hold_expires_at = now() - interval '1 minute' where id = $1", [id]);
    expect(await available(d(140), d(140))).toBe(500);
  });

  it("customer cannot confirm payment or read other customers' orders", async () => {
    const { data: id } = await order(alice, d(160), d(160), 1);
    const { error } = await alice.rpc("confirm_payment", { p_order_id: id, p_provider: "x", p_txn_id: "x", p_amount: 5, p_raw: {} });
    expect(error).not.toBeNull();
    const { data, error: readErr } = await bob.from("orders").select("id").eq("id", id);
    expect(readErr).toBeNull();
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

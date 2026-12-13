/**
 * Voice agent tool logic, run against the preview catalog (no database / no OpenAI calls).
 * Verifies the numbers the agent will say come from the same pricing rules as the website.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { buildInstructions } from "@/lib/voice/agent";

let tools: typeof import("@/lib/voice/catalog-tools");

beforeAll(async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.DATABASE_URL;
  tools = await import("@/lib/voice/catalog-tools");
});

describe("checkDates", () => {
  it("counts billing days inclusively and gives a Hebrew label", () => {
    expect(tools.checkDates("2026-12-15", "2026-12-17", "2026-11-28")).toEqual({
      ok: true,
      start: "2026-12-15",
      end: "2026-12-17",
      billing_days: 3,
      label: "15–17 בדצמבר 2026",
    });
  });
  it("rejects a start date that is today or earlier", () => {
    const r = tools.checkDates("2026-11-28", "2026-11-30", "2026-11-28");
    expect(r.ok).toBe(false);
  });
});

describe("catalogSummary", () => {
  it("lists every variant from spec §3 with a price", async () => {
    const { categories, items } = await tools.catalogSummary();
    expect(categories.map((c) => c.name)).toEqual(["כיסאות", "שולחנות", "דשא", "מפות", "כיסויי כיסאות", "קשתות מעבר"]);
    // 9 chairs + 6 tables + 2 grass + 5 cloths + 5 covers + 4 arches
    expect(items).toHaveLength(31);
    expect(items.every((i) => i.daily_price_ils > 0 && i.variant_id.length === 36)).toBe(true);
  });
});

describe("availability and cart", () => {
  it("returns available quantities for known variants only", async () => {
    const { items } = await tools.catalogSummary();
    const chair = items.find((i) => i.category === "כיסאות")!;
    const r = await tools.availabilityFor([chair.variant_id, "00000000-0000-4000-8000-999999999999"], "2026-12-15", "2026-12-17");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.items).toHaveLength(1);
      expect(r.billing_days).toBe(3);
      expect(r.items[0].available).toBeGreaterThanOrEqual(0);
    }
  });

  it("prices the cart server-side: 100 chairs × 5 ₪ × 3 days = 1,500 ₪", async () => {
    const { items } = await tools.catalogSummary();
    const chair = items.find((i) => i.category === "כיסאות" && i.daily_price_ils === 5)!;
    const s = await tools.cartSummary({ start: "2026-12-15", end: "2026-12-17", items: [{ variantId: chair.variant_id, qty: 100 }] });
    expect(s.total_ils).toBe(1500);
    expect(s.billing_days).toBe(3);
    expect(s.lines[0].line_total_ils).toBe(1500);
  });

  it("flags quantities above available stock", async () => {
    const { items } = await tools.catalogSummary();
    const arch = items.find((i) => i.category === "קשתות מעבר")!; // only 3 in stock
    const s = await tools.cartSummary({ start: "2026-12-15", end: "2026-12-17", items: [{ variantId: arch.variant_id, qty: 50 }] });
    expect(s.lines[0].enough_stock).toBe(false);
    expect(s.ready_for_checkout).toBe(false);
  });
});

describe("agent instructions", () => {
  it("include today's date and the key business rules", () => {
    const text = buildInstructions("2026-11-28");
    expect(text).toContain("2026-11-28");
    expect(text).toContain("הובלה");
    expect(text).toContain("מע״מ");
    expect(text).toContain("12 תשלומים");
    expect(text).toMatch(/אינך מקבל\/ת פרטי תשלום/);
  });
});

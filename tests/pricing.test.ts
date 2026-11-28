import { describe, expect, it } from "vitest";
import { billingDays, blockRange, lineTotal, orderTotal, validateRentalDates, addDays } from "@/lib/pricing";

describe("billingDays", () => {
  it("counts both start and end (Nov 1–3 = 3 days)", () => {
    expect(billingDays("2026-11-01", "2026-11-03")).toBe(3);
  });
  it("single-day rental = 1", () => {
    expect(billingDays("2026-11-01", "2026-11-01")).toBe(1);
  });
  it("crosses month boundary", () => {
    expect(billingDays("2026-10-30", "2026-11-02")).toBe(4);
  });
  it("throws when end < start", () => {
    expect(() => billingDays("2026-11-03", "2026-11-01")).toThrow();
  });
});

describe("blockRange", () => {
  it("adds one buffer day on each side (spec §5.2)", () => {
    expect(blockRange("2026-11-01", "2026-11-03")).toEqual({
      blockStart: "2026-10-31",
      blockEnd: "2026-11-04",
      days: 5,
    });
  });
  it("handles year boundary", () => {
    expect(blockRange("2027-01-01", "2027-01-01")).toEqual({ blockStart: "2026-12-31", blockEnd: "2027-01-02", days: 3 });
  });
});

describe("pricing", () => {
  it("100 chairs × 5 ₪ × 3 days = 1,500 ₪ (spec §4.2)", () => {
    expect(lineTotal(5, 100, 3)).toBe(1500);
  });
  it("multi-item order totals 2,250 ₪ (spec §4.3)", () => {
    const lines = [
      { dailyPrice: 5, qty: 100 },
      { dailyPrice: 20, qty: 10 },
      { dailyPrice: 10, qty: 5 },
    ];
    expect(orderTotal(lines, 3)).toBe(2250);
  });
  it("rounds to agorot", () => {
    expect(lineTotal(2.335, 3, 1)).toBe(7.01);
  });
});

describe("validateRentalDates", () => {
  const today = "2026-11-28";
  it("rejects today or past start", () => {
    expect(validateRentalDates(today, addDays(today, 2), today)).not.toBeNull();
  });
  it("rejects end before start", () => {
    expect(validateRentalDates("2026-12-05", "2026-12-04", today)).not.toBeNull();
  });
  it("accepts a valid future range", () => {
    expect(validateRentalDates("2026-12-05", "2026-12-07", today)).toBeNull();
  });
});

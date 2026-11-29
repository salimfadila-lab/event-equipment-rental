import { describe, expect, it } from "vitest";
import { A11Y_BOOT_SCRIPT, A11Y_DEFAULT, A11Y_STORAGE_KEY, a11yClasses, parseA11y, toContact, type A11yState } from "@/lib/accessibility";

/** Runs the inline <head> script against a fake document + localStorage and returns the classes it added. */
function runBootScript(saved: string | null): string[] {
  const added: string[] = [];
  const documentStub = { documentElement: { classList: { add: (c: string) => added.push(c) } } };
  const storage = { getItem: (k: string) => (k === A11Y_STORAGE_KEY ? saved : null) };
  new Function("document", "localStorage", A11Y_BOOT_SCRIPT)(documentStub, storage);
  return added;
}

describe("accessibility preferences", () => {
  it("defaults to no extra classes", () => {
    expect(a11yClasses(A11Y_DEFAULT)).toEqual([]);
  });

  it("maps every preference to its class", () => {
    const s: A11yState = { textSize: 2, contrast: true, links: true, motion: true };
    expect(a11yClasses(s)).toEqual(["a11y-text-xl", "a11y-contrast", "a11y-links", "a11y-no-motion"]);
  });

  it("parses saved values defensively", () => {
    expect(parseA11y(null)).toEqual(A11Y_DEFAULT);
    expect(parseA11y("not json")).toEqual(A11Y_DEFAULT);
    expect(parseA11y('{"textSize":7,"contrast":"yes"}')).toEqual(A11Y_DEFAULT);
    expect(parseA11y('{"textSize":1,"links":true}')).toEqual({ ...A11Y_DEFAULT, textSize: 1, links: true });
  });

  it("the pre-paint boot script applies exactly the same classes as the panel", () => {
    const states: A11yState[] = [
      A11Y_DEFAULT,
      { textSize: 1, contrast: false, links: true, motion: false },
      { textSize: 2, contrast: true, links: true, motion: true },
    ];
    for (const s of states) {
      expect(runBootScript(JSON.stringify(s)).sort()).toEqual(a11yClasses(s).sort());
    }
    expect(runBootScript(null)).toEqual([]);
    expect(runBootScript("{broken")).toEqual([]); // never throws
  });
});

describe("accessibility statement contact (Regulation 35ה)", () => {
  it("is complete only with a coordinator and a phone or email", () => {
    expect(toContact({}).complete).toBe(false);
    expect(toContact({ name: "דנה" }).complete).toBe(false);
    expect(toContact({ name: "דנה", phone: "050-0000000" }).complete).toBe(true);
    expect(toContact({ name: "דנה", email: "a@b.co" }).complete).toBe(true);
  });

  it("trims values and falls back to a default update date", () => {
    const c = toContact({ name: "  דנה  ", phone: " 050 ", updated: "" });
    expect(c.coordinator).toBe("דנה");
    expect(c.phone).toBe("050");
    expect(c.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

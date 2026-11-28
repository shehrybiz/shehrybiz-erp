import { describe, expect, it } from "vitest";
import { billAmountsMatch } from "./calc";

describe("billAmountsMatch", () => {
  it("accepts matching rounded totals and rejects inconsistent amounts", () => {
    expect(billAmountsMatch(100, 15, 115)).toBe(true);
    expect(billAmountsMatch(100, 15, 114.99)).toBe(false);
  });

  it("rejects negative tax, non-finite values, and zero totals", () => {
    expect(billAmountsMatch(100, -1, 99)).toBe(false);
    expect(billAmountsMatch(Number.NaN, 0, 1)).toBe(false);
    expect(billAmountsMatch(0, 0, 0)).toBe(false);
  });
});

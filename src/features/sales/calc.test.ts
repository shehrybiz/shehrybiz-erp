import { describe, expect, it } from "vitest";
import { lineMath, sumLines } from "./calc";
import type { PaymentMethod } from "./types";
import { parseAmounts } from "./sales-entry";

describe("lineMath", () => {
  it("computes commission + 15% commission VAT + net", () => {
    const line = lineMath(1000, 2, true);
    expect(line.gross).toBe(1000);
    expect(line.commission).toBe(20);
    expect(line.vat).toBe(3);
    expect(line.net).toBe(977);
  });

  it("skips VAT when applyVat is false", () => {
    const line = lineMath(1000, 2, false);
    expect(line.commission).toBe(20);
    expect(line.vat).toBe(0);
    expect(line.net).toBe(980);
  });

  it("treats non-positive gross as zero", () => {
    expect(lineMath(-50, 2, true)).toEqual({
      gross: 0,
      commission: 0,
      vat: 0,
      net: 0,
    });
  });
});

describe("sumLines", () => {
  it("sums without floating drift", () => {
    const total = sumLines([lineMath(100, 1.5, true), lineMath(200, 1.5, true)]);
    expect(total.gross).toBe(300);
    expect(total.commission).toBe(4.5);
    expect(total.vat).toBe(0.68);
    expect(total.net).toBe(294.82);
  });

  describe("parseAmounts", () => {
    const methods: PaymentMethod[] = [
      { id: "cash", name: "Cash", commission_rate: 0, apply_commission_vat: false },
      { id: "card", name: "Card", commission_rate: 0, apply_commission_vat: false },
    ];

    it("rejects blank and zero-only payment entries", () => {
      expect(parseAmounts({ cash: "", card: "0" }, methods)).toBeNull();
      expect(parseAmounts({}, [])).toBeNull();
    });

    it("accepts at least one positive amount and rejects negatives", () => {
      expect(parseAmounts({ cash: "0", card: "12.5" }, methods)).toEqual({
        cash: 0,
        card: 12.5,
      });
      expect(parseAmounts({ cash: "-1" }, methods)).toBeNull();
    });
  });
});

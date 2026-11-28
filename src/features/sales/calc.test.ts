import { describe, expect, it } from "vitest";
import { lineMath, sumLines } from "./calc";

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
});

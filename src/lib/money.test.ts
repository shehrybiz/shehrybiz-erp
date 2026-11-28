import { describe, expect, it } from "vitest";
import { formatSar, money, num, parseMoney, round2 } from "./money";

describe("round2", () => {
  it("rounds positive values to 2dp", () => {
    expect(round2(1.006)).toBe(1.01);
    expect(round2(10.1)).toBe(10.1);
    expect(round2(10.125)).toBe(10.13);
  });

  it("rounds negative refunds/shortages accurately", () => {
    expect(round2(-1.006)).toBe(-1.01);
    expect(round2(-10.126)).toBe(-10.13);
    expect(round2(-0.004)).toBe(0);
  });

  it("normalizes -0 to 0", () => {
    expect(Object.is(round2(-0), 0)).toBe(true);
    expect(round2(-0.0001)).toBe(0);
  });

  it("treats non-finite as 0", () => {
    expect(round2(Number.NaN)).toBe(0);
    expect(round2(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("money / formatSar / parseMoney / num", () => {
  it("formats SAR display", () => {
    expect(money(12.5)).toBe("12.50");
    expect(formatSar(-3.1)).toBe("-3.10");
  });

  it("parses money strings", () => {
    expect(parseMoney("")).toBe(0);
    expect(parseMoney("12.34")).toBe(12.34);
    expect(parseMoney("12.345")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });

  it("coerces unknown numbers", () => {
    expect(num("5.5")).toBe(5.5);
    expect(num(null)).toBe(0);
    expect(num("x")).toBe(0);
  });
});

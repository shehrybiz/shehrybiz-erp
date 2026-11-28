import { describe, expect, it } from "vitest";
import { expectedCash, variance } from "./calc";

describe("expectedCash", () => {
  it("uses opening + cashSales - expenses - advances - cashBills", () => {
    expect(
      expectedCash({
        openingBalance: 500,
        cashSales: 1000,
        cashExpenses: 100,
        cashAdvances: 50,
        cashBills: 25,
      }),
    ).toBe(1325);
  });

  it("can go negative for cash shortages", () => {
    expect(
      expectedCash({
        openingBalance: 10,
        cashSales: 0,
        cashExpenses: 50,
        cashAdvances: 0,
        cashBills: 0,
      }),
    ).toBe(-40);
  });

  it("ignores non-cash methods by formula (only cash parts are passed in)", () => {
    // Card/Transfer/Credit bills never enter cashBills — API filters payment_method = Cash.
    const withCashBill = expectedCash({
      openingBalance: 100,
      cashSales: 0,
      cashExpenses: 0,
      cashAdvances: 0,
      cashBills: 40,
    });
    const withoutNonCash = expectedCash({
      openingBalance: 100,
      cashSales: 0,
      cashExpenses: 0,
      cashAdvances: 0,
      cashBills: 0,
    });
    expect(withCashBill).toBe(60);
    expect(withoutNonCash).toBe(100);
  });
});

describe("variance", () => {
  it("positive shortage and negative excess", () => {
    expect(variance(100, 80)).toBe(20);
    expect(variance(100, 120)).toBe(-20);
  });
});

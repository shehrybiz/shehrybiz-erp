import { describe, expect, it } from "vitest";
import { netPay, prorataBase, round2 } from "./calc";

describe("prorataBase", () => {
  it("returns full salary when joining is outside period", () => {
    expect(prorataBase(3000, "2025-01-15", 2026, 3)).toBe(3000);
  });

  it("prorates join-month by days worked", () => {
    // March 2026 has 31 days; join day 16 → 16 days worked
    expect(prorataBase(3100, "2026-03-16", 2026, 3)).toBe(1600);
  });
});

describe("netPay Mudad identity", () => {
  it("satisfies round2(basic + bonus - advances - deductions) === net", () => {
    const basic = round2(5000.129);
    const bonus = round2(250.555);
    const advances = round2(100.111);
    const deductions = round2(50.999);
    const net = netPay(basic, bonus, advances, deductions);
    expect(basic).toBe(5000.13);
    expect(bonus).toBe(250.56);
    expect(advances).toBe(100.11);
    expect(deductions).toBe(51);
    expect(net).toBe(round2(basic + bonus - advances - deductions));
    expect(net).toBe(5099.58);
  });
});

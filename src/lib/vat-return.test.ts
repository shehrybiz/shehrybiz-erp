import { describe, expect, it } from "vitest";
import { computeVatReturn } from "./vat-return";

describe("computeVatReturn", () => {
  it("computes payable VAT (output > input)", () => {
    const vat = computeVatReturn({
      grossSales: 1150,
      billTax: 50,
      commissionVat: 10,
    });
    expect(vat.outputVat).toBe(150);
    expect(vat.inputVatBills).toBe(50);
    expect(vat.inputVatCommission).toBe(10);
    expect(vat.inputVat).toBe(60);
    expect(vat.netVat).toBe(90);
  });

  it("computes refundable VAT when input exceeds output", () => {
    const vat = computeVatReturn({
      grossSales: 115,
      billTax: 80,
      commissionVat: 20,
    });
    expect(vat.outputVat).toBe(15);
    expect(vat.inputVat).toBe(100);
    expect(vat.netVat).toBe(-85);
  });
});

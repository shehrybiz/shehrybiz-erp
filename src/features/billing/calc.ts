import { computeVatReturn } from "@/lib/vat-return";
import { money, round2 } from "@/lib/money";
import type { BillPaymentMethod, BillPaymentStatus, VatQuarter } from "./types";
import { taxFromExcl, totalFromExcl } from "./zatca";

export { money, round2 };

export function defaultStatusForMethod(method: BillPaymentMethod): BillPaymentStatus {
  return method === "Credit" ? "unpaid" : "paid";
}

export function defaultPaidAmount(
  method: BillPaymentMethod,
  total: number,
  status: BillPaymentStatus,
): number {
  if (method !== "Credit") return round2(total);
  if (status === "paid") return round2(total);
  if (status === "unpaid") return 0;
  return 0;
}

export function recomputeFromExcl(excl: number): { tax: number; total: number } {
  const tax = taxFromExcl(excl);
  return { tax, total: totalFromExcl(excl, tax) };
}

export function billAmountsMatch(excl: number, tax: number, total: number): boolean {
  return (
    Number.isFinite(excl) &&
    Number.isFinite(tax) &&
    Number.isFinite(total) &&
    excl >= 0 &&
    tax >= 0 &&
    total > 0 &&
    round2(excl + tax) === round2(total)
  );
}

export function quarterDateRange(year: number, quarter: VatQuarter): { from: string; to: string } {
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  const from = `${year}-${String(startMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(year, endMonth, 0).getDate();
  const to = `${year}-${String(endMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { from, to };
}

/** VAT-inclusive sales → Output VAT = sales * 15 / 115 */
export function outputVatFromGrossSales(gross: number): number {
  return computeVatReturn({ grossSales: gross, billTax: 0, commissionVat: 0 }).outputVat;
}

export { computeVatReturn };

/** Shared ZATCA-style VAT return math (Billing + Dashboard). */

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export type VatReturnInput = {
  grossSales: number;
  billTax: number;
  commissionVat: number;
};

export type VatReturnResult = {
  outputVat: number;
  inputVat: number;
  inputVatBills: number;
  inputVatCommission: number;
  netVat: number;
};

/**
 * Output VAT = gross * 15 / 115 (VAT-inclusive sales).
 * Input VAT = bill tax_amount + sales commission VAT.
 * Credit bills contribute to input VAT, never to cash drawer.
 */
export function computeVatReturn(input: VatReturnInput): VatReturnResult {
  const grossSales = Number.isFinite(input.grossSales) ? input.grossSales : 0;
  const billTax = Number.isFinite(input.billTax) ? input.billTax : 0;
  const commissionVat = Number.isFinite(input.commissionVat)
    ? input.commissionVat
    : 0;
  const outputVat = round2((grossSales * 15) / 115);
  const inputVatBills = round2(billTax);
  const inputVatCommission = round2(commissionVat);
  const inputVat = round2(inputVatBills + inputVatCommission);
  return {
    outputVat,
    inputVat,
    inputVatBills,
    inputVatCommission,
    netVat: round2(outputVat - inputVat),
  };
}

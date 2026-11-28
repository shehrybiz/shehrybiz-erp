import type { CashReconParts } from "./types";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

/** Expected cash in hand: opening carried from prior days, plus today's cash in, minus cash out. */
export function expectedCash(parts: CashReconParts): number {
  return round2(
    parts.openingBalance +
      parts.cashSales -
      parts.cashExpenses -
      parts.cashAdvances -
      parts.cashBills,
  );
}

/** Positive = shortage (expected > handed); negative = excess. */
export function variance(expected: number, handedOver: number): number {
  return round2(expected - handedOver);
}

export function sumAmounts(values: number[]): number {
  return round2(values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0));
}

export type PriorDayCash = {
  date: string;
  sales: number;
  expenses: number;
  advances: number;
  bills: number;
  handed: number;
};

/** Drawer balance at the start of `beforeDate`, after every earlier day's cash in, cash out, and handovers. */
export function openingFromHistory(days: PriorDayCash[], beforeDate: string): number {
  const ordered = days
    .filter((day) => day.date < beforeDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  let balance = 0;
  for (const day of ordered) {
    const expected = round2(balance + day.sales - day.expenses - day.advances - day.bills);
    balance = round2(expected - day.handed);
  }
  return balance;
}

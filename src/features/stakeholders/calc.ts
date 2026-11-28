import type { StakeholderTxn, TxnType } from "./types";

export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isCredit(type: TxnType): boolean {
  return type === "Capital" || type === "Investment";
}

/** Balance = Capital + Investment − Drawing − Payout (no percentages). */
export function ledgerBalance(txns: StakeholderTxn[]): number {
  return round2(
    txns.reduce((total, txn) => {
      const amount = Number.isFinite(txn.amount) ? txn.amount : 0;
      return isCredit(txn.txn_type) ? total + amount : total - amount;
    }, 0),
  );
}

export { formatRiyadhDate as todayIso } from "@/lib/riyadh-date";

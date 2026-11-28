import { money, round2 } from "@/lib/money";
import type { StakeholderTxn, TxnType } from "./types";

export { money, round2 };
export { formatRiyadhDate as todayIso } from "@/lib/riyadh-date";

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

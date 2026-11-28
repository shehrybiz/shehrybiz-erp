export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Business date in Asia/Riyadh (YYYY-MM-DD). */
export { formatRiyadhDate as todayIsoRiyadh } from "@/lib/riyadh-date";

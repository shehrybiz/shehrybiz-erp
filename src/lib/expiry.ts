import { formatRiyadhDate } from "@/lib/riyadh-date";

export type ExpiryTone = "red" | "orange" | "yellow" | "green" | "none";

export function riyadhToday(now = new Date()): string {
  return formatRiyadhDate(now);
}

/** Days until expiry in Asia/Riyadh calendar date (negative = expired). */
export function daysUntil(expiryIso: string | null | undefined, today = riyadhToday()): number | null {
  if (!expiryIso) return null;
  const expiry = expiryIso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return null;
  const start = Date.parse(`${today}T00:00:00+03:00`);
  const end = Date.parse(`${expiry}T00:00:00+03:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  return Math.round((end - start) / 86_400_000);
}

/** Spec: Red <0d, Orange 0–3d, Yellow 4–15d, Green >15d. */
export function expiryTone(days: number | null): ExpiryTone {
  if (days === null) return "none";
  if (days < 0) return "red";
  if (days <= 3) return "orange";
  if (days <= 15) return "yellow";
  return "green";
}

export const TONE_CLASS: Record<ExpiryTone, string> = {
  red: "bg-red-100 text-red-800 border-red-200",
  orange: "bg-orange-100 text-orange-800 border-orange-200",
  yellow: "bg-yellow-100 text-yellow-900 border-yellow-200",
  green: "bg-emerald-100 text-emerald-800 border-emerald-200",
  none: "bg-slate-100 text-slate-600 border-slate-200",
};

export const TONE_ORDER: Record<ExpiryTone, number> = {
  red: 0,
  orange: 1,
  yellow: 2,
  green: 3,
  none: 4,
};

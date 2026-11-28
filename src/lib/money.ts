/** Shared SAR money helpers — single source of truth for rounding & display. */

/** Round to 2 decimal places; sign-safe for refunds/shortages; `-0` → `0`. */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const result =
    Math.sign(value) * (Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100);
  return result === 0 ? 0 : result;
}

/** Fixed 2dp display string (no currency symbol). */
export function money(value: number): string {
  return round2(Number.isFinite(value) ? value : 0).toFixed(2);
}

/** Alias for SAR display — same as `money`. */
export function formatSar(value: number): string {
  return money(value);
}

/**
 * Parse a money input string.
 * Empty → `0`; invalid → `null`; otherwise rounded to 2dp.
 */
export function parseMoney(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return round2(Number(trimmed));
}

/** Coerce unknown DB/JSON values to a finite number (else 0). */
export function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

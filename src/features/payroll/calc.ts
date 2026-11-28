import { formatRiyadhDate } from "@/lib/riyadh-date";

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export function riyadhToday(now = new Date()): string {
  return formatRiyadhDate(now);
}

export function previousPeriod(todayIso: string): { year: number; month: number } {
  const [year, month] = todayIso.slice(0, 10).split("-").map(Number);
  if (!year || !month) return { year: 2026, month: 1 };
  if (month === 1) return { year: year - 1, month: 12 };
  return { year, month: month - 1 };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function periodBounds(year: number, month: number): { start: string; end: string } {
  const monthText = String(month).padStart(2, "0");
  const endDay = String(daysInMonth(year, month)).padStart(2, "0");
  return { start: `${year}-${monthText}-01`, end: `${year}-${monthText}-${endDay}` };
}

export function prorataBase(
  salary: number,
  joining: string | null,
  year: number,
  month: number,
): number {
  const safe = Number.isFinite(salary) && salary > 0 ? salary : 0;
  if (!joining) return round2(safe);
  const [joinYear, joinMonth, joinDay] = joining.slice(0, 10).split("-").map(Number);
  if (joinYear !== year || joinMonth !== month || !joinDay) return round2(safe);
  const total = daysInMonth(year, month);
  const worked = Math.max(0, total - joinDay + 1);
  return round2((safe * worked) / total);
}

/** Round each figure to 2dp first, then Net = round2(basic + bonus − advances − deductions). */
export function netPay(base: number, bonus: number, advances: number, deductions: number): number {
  const basic = round2(base);
  const bonusR = round2(bonus);
  const advancesR = round2(advances);
  const deductionsR = round2(deductions);
  return round2(basic + bonusR - advancesR - deductionsR);
}

/** Force Excel to treat long IDs as text (avoids scientific notation). */
export function excelText(value: string): string {
  if (!value) return "";
  return `\t${value}`;
}

export function parseMoney(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return round2(Number(trimmed));
}

export function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

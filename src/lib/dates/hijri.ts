import { toHijri, toGregorian } from "hijri-converter";

export type GregorianParts = { gy: number; gm: number; gd: number };
export type HijriParts = { hy: number; hm: number; hd: number };

export function gregorianToHijri(date: Date | string): HijriParts {
  const d = typeof date === "string" ? new Date(date) : date;
  const { hy, hm, hd } = toHijri(
    d.getFullYear(),
    d.getMonth() + 1,
    d.getDate(),
  );
  return { hy, hm, hd };
}

export function hijriToGregorian(hy: number, hm: number, hd: number): Date {
  const { gy, gm, gd } = toGregorian(hy, hm, hd);
  return new Date(gy, gm - 1, gd);
}

export function formatGregorian(
  date: Date | string,
  locale: "en" | "ar" = "en",
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    calendar: "gregory",
  }).format(d);
}

export function formatHijri(
  date: Date | string,
  locale: "en" | "ar" = "ar",
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    calendar: "islamic-umalqura",
  }).format(d);
}

export function formatDualDate(
  date: Date | string,
  locale: "en" | "ar" = "en",
): string {
  return `${formatGregorian(date, locale)} / ${formatHijri(date, locale)}`;
}

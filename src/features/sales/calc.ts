import type { LineMath, PaymentMethod } from "./types";

const ORDER = ["Cash", "Mada", "Visa", "Mastercard", "Amex", "Transfer"];

export function sortMethods(methods: PaymentMethod[]): PaymentMethod[] {
  return [...methods].sort((a, b) => {
    const ai = ORDER.indexOf(a.name);
    const bi = ORDER.indexOf(b.name);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function lineMath(gross: number, rate: number, applyVat: boolean): LineMath {
  const safe = Number.isFinite(gross) && gross > 0 ? gross : 0;
  const commission = round2((safe * Number(rate)) / 100);
  const vat = applyVat ? round2(commission * 0.15) : 0;
  const net = round2(safe - commission - vat);
  return { gross: round2(safe), commission, vat, net };
}

export function sumLines(lines: LineMath[]): LineMath {
  return lines.reduce(
    (total, line) => ({
      gross: round2(total.gross + line.gross),
      commission: round2(total.commission + line.commission),
      vat: round2(total.vat + line.vat),
      net: round2(total.net + line.net),
    }),
    { gross: 0, commission: 0, vat: 0, net: 0 },
  );
}

export function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

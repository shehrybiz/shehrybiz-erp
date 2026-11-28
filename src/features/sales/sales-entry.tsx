"use client";

import { useMemo } from "react";
import { useLanguage } from "@/contexts/language-context";
import { lineMath, money, sumLines } from "./calc";
import type { PaymentMethod } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base tabular-nums text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-900";

const METHOD_LABEL = {
  Cash: "methodCash",
  Mada: "methodMada",
  Visa: "methodVisa",
  Mastercard: "methodMastercard",
  Amex: "methodAmex",
  Transfer: "methodTransfer",
} as const;

export function methodLabel(
  name: string,
  labels: Record<(typeof METHOD_LABEL)[keyof typeof METHOD_LABEL], string>,
): string {
  const key = METHOD_LABEL[name as keyof typeof METHOD_LABEL];
  return key ? labels[key] : name;
}

export function SalesEntry({
  methods,
  amounts,
  onChange,
  readOnly,
}: {
  methods: PaymentMethod[];
  amounts: Record<string, string>;
  onChange: (methodId: string, value: string) => void;
  readOnly: boolean;
}) {
  const { t } = useLanguage();
  const totals = useMemo(() => {
    return sumLines(
      methods.map((method) =>
        lineMath(Number(amounts[method.id] || 0), method.commission_rate, method.apply_commission_vat),
      ),
    );
  }, [amounts, methods]);

  const figures = [
    [t.sales.gross, totals.gross],
    [t.sales.commission, totals.commission],
    [t.sales.commissionVat, totals.vat],
    [t.sales.net, totals.net],
  ] as const;

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {methods.map((method) => (
          <label key={method.id} className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-900">
              {methodLabel(method.name, t.sales)}
            </span>
            <input
              inputMode="decimal"
              value={amounts[method.id] ?? ""}
              disabled={readOnly}
              placeholder="0.00"
              onChange={(event) => onChange(method.id, event.target.value)}
              className={fieldClass}
            />
          </label>
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        {figures.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[var(--erp-border)] bg-slate-50 px-3 py-2">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{money(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function parseAmounts(amounts: Record<string, string>, methods: PaymentMethod[]): Record<string, number> | null {
  const parsed: Record<string, number> = {};
  let hasPositiveAmount = false;
  for (const method of methods) {
    const raw = (amounts[method.id] ?? "").trim();
    if (!raw) {
      parsed[method.id] = 0;
      continue;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) return null;
    parsed[method.id] = value;
    if (value > 0) hasPositiveAmount = true;
  }
  return hasPositiveAmount ? parsed : null;
}

export function amountsFromSale(
  methods: PaymentMethod[],
  lines: { payment_method_id: string; gross_amount: number }[],
): Record<string, string> {
  const byId = new Map(lines.map((line) => [line.payment_method_id, line.gross_amount]));
  return Object.fromEntries(
    methods.map((method) => [method.id, byId.has(method.id) ? String(byId.get(method.id)) : ""]),
  );
}

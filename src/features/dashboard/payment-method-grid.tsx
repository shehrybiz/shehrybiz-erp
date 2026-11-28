"use client";

import { useLanguage } from "@/contexts/language-context";
import { money } from "./calc";
import type { DashboardSummary, PaymentMethodKey } from "./types";

const COLORS: Record<PaymentMethodKey, string> = {
  Cash: "#10B981",
  Mada: "#2563EB",
  Visa: "#6366F1",
  Mastercard: "#F59E0B",
  Amex: "#0EA5E9",
  Transfer: "#64748B",
};

export function PaymentMethodGrid({ summary }: { summary: DashboardSummary }) {
  const { t } = useLanguage();
  const total = summary.periodSales.gross || 1;
  const labels: Record<PaymentMethodKey, string> = {
    Cash: t.dashboard.pmCash,
    Mada: t.dashboard.pmMada,
    Visa: t.dashboard.pmVisa,
    Mastercard: t.dashboard.pmMastercard,
    Amex: t.dashboard.pmAmex,
    Transfer: t.dashboard.pmTransfer,
  };

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {t.dashboard.paymentBreakdownTitle}
        </h2>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {t.dashboard.commVatNote}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {summary.paymentMethods.map((pm) => {
          const pct = Math.round((pm.gross / total) * 100);
          return (
            <div
              key={pm.key}
              className="admin-exec-card rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-200/10 dark:bg-[#0F2136]"
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: COLORS[pm.key] }}
                  />
                  {labels[pm.key]}
                </span>
                <span className="tabular-nums text-slate-400 dark:text-slate-500" dir="ltr">
                  {pct}%
                </span>
              </div>
              <p className="mt-2 text-base font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
                {money(pm.gross)}
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: COLORS[pm.key] }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

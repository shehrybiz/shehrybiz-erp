"use client";

import { useLanguage } from "@/contexts/language-context";
import { money } from "./calc";
import type { DashboardSummary } from "./types";

export function KpiHeroRow({ summary }: { summary: DashboardSummary }) {
  const { t } = useLanguage();
  const variance = summary.cashVarianceTotal;
  const balanced = Math.abs(variance) < 0.01;

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:gap-5">
      <Card accent="from-[#2563EB] to-[#60A5FA]">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dashboard.kpiSalesTitle}
        </span>
        <Money value={summary.periodSales.gross} />
        <Footer
          label={t.dashboard.kpiNetReceivable}
          value={money(summary.periodSales.net)}
          valueClass="text-[#2563EB] dark:text-[#60A5FA]"
        />
      </Card>
      <Card accent="from-[#D97706] via-[#F59E0B] to-[#FDE68A]">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dashboard.kpiCashTitle}
        </span>
        <Money value={summary.expectedCashTotal} />
        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-slate-200/10">
          <span className="text-slate-500 dark:text-slate-400">{t.dashboard.kpiHandoverVar}</span>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
              balanced
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
            }`}
            dir="ltr"
          >
            {balanced ? t.dashboard.statusBalanced : `${money(variance)} SAR`}
          </span>
        </div>
      </Card>
      <Card accent="from-rose-600 to-amber-500">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dashboard.kpiExpensesTitle}
        </span>
        <Money value={summary.expensesTotal} />
        <Footer
          label={t.dashboard.kpiCreditPayables}
          value={`${money(summary.credit.unpaidAmount)} SAR`}
          valueClass="text-amber-600 dark:text-amber-400"
        />
      </Card>
      <Card accent="from-[#059669] to-[#34D399]">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.dashboard.kpiSurplusTitle}
        </span>
        <Money value={summary.netOperatingPosition} emphasize />
        <Footer
          label={t.dashboard.kpiVatEst}
          value={`${money(summary.vat.netVat)} SAR`}
          valueClass="text-slate-700 dark:text-slate-200"
        />
      </Card>
    </section>
  );
}

function Card({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="admin-exec-card relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-200/10 dark:bg-[#0F2136]">
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accent}`} />
      {children}
    </div>
  );
}

function Money({ value, emphasize }: { value: number; emphasize?: boolean }) {
  return (
    <div className="mt-3 flex items-baseline gap-1.5" dir="ltr">
      <span className="text-xs font-bold text-slate-400 dark:text-slate-500">SAR</span>
      <span
        className={`text-2xl font-extrabold tabular-nums sm:text-[26px] ${
          emphasize ? "text-emerald-600 dark:text-[#34D399]" : "text-slate-900 dark:text-white"
        }`}
      >
        {money(value)}
      </span>
    </div>
  );
}

function Footer({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass: string;
}) {
  return (
    <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-slate-200/10">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`font-bold tabular-nums ${valueClass}`} dir="ltr">
        {value}
      </span>
    </div>
  );
}

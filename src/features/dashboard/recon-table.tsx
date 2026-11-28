"use client";

import { useLanguage } from "@/contexts/language-context";
import { money } from "./calc";
import type { DashboardSummary } from "./types";

export function ReconTable({ summary }: { summary: DashboardSummary }) {
  const { t } = useLanguage();

  return (
    <section className="admin-exec-card overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-200/10 dark:bg-[#0F2136]">
      <div className="border-b border-slate-200 p-5 sm:px-6 dark:border-slate-200/10">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {t.dashboard.storeTableTitle}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.dashboard.storeTableSub}
        </p>
      </div>
      {summary.cashRows.length === 0 ? (
        <p className="p-5 text-sm text-slate-500 dark:text-slate-400">{t.dashboard.noCash}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#0A1624]/70">
              <tr>
                <th className="px-5 py-3.5 text-start">{t.dashboard.colStore}</th>
                <th className="px-4 py-3.5 text-end">{t.dashboard.colGrossSales}</th>
                <th className="px-4 py-3.5 text-end">{t.dashboard.colExpenses}</th>
                <th className="px-4 py-3.5 text-end">{t.dashboard.colExpectedCash}</th>
                <th className="px-4 py-3.5 text-end">{t.dashboard.colHandover}</th>
                <th className="px-4 py-3.5 text-end">{t.dashboard.colVariance}</th>
                <th className="px-5 py-3.5 text-center">{t.dashboard.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-200/10 sm:text-[13px]">
              {summary.cashRows.map((row) => {
                const balanced = Math.abs(row.variance) < 0.01;
                return (
                  <tr key={row.storeId} className="hover:bg-slate-50 dark:hover:bg-[#162D47]/50">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">{row.storeLabel}</div>
                      {row.storeCode ? (
                        <div className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500" dir="ltr">
                          {row.storeCode}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 text-end font-bold tabular-nums text-slate-900 dark:text-white" dir="ltr">
                      {money(row.sales)}
                    </td>
                    <td className="px-4 py-3.5 text-end tabular-nums text-slate-600 dark:text-slate-300" dir="ltr">
                      {money(row.expenses)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-semibold tabular-nums text-slate-800 dark:text-slate-100" dir="ltr">
                      {money(row.expected)}
                    </td>
                    <td className="px-4 py-3.5 text-end font-semibold tabular-nums text-slate-800 dark:text-slate-100" dir="ltr">
                      {money(row.handed)}
                    </td>
                    <td className="px-4 py-3.5 text-end">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          balanced
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                        }`}
                        dir="ltr"
                      >
                        {balanced ? t.dashboard.statusBalanced : money(row.variance)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        {row.locked ? (
                          <>
                            <LockIcon />
                            {t.dashboard.statusLocked}
                          </>
                        ) : (
                          t.dashboard.statusOpen
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3 text-amber-500 dark:text-amber-300" fill="currentColor" aria-hidden>
      <path d="M4.5 7V5.5a3.5 3.5 0 1 1 7 0V7h.75A1.75 1.75 0 0 1 14 8.75v4.5A1.75 1.75 0 0 1 12.25 15h-8.5A1.75 1.75 0 0 1 2 13.25v-4.5A1.75 1.75 0 0 1 3.75 7H4.5Zm1.5 0h4V5.5a2 2 0 1 0-4 0V7Z" />
    </svg>
  );
}

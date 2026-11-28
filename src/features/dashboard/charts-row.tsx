"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "@/contexts/language-context";
import { useAppThemeDark } from "@/components/layout/theme-toggle";
import { money } from "./calc";
import type { DashboardSummary } from "./types";

export function ChartsRow({ summary }: { summary: DashboardSummary }) {
  const { t } = useLanguage();
  const dark = useAppThemeDark();
  const barData = summary.shopCompare.map((row) => ({
    name: row.storeLabel,
    sales: row.sales,
    expenses: row.expenses,
  }));

  const cash = summary.paymentMethods.find((p) => p.key === "Cash")?.gross ?? 0;
  const mada = summary.paymentMethods.find((p) => p.key === "Mada")?.gross ?? 0;
  const cards =
    (summary.paymentMethods.find((p) => p.key === "Visa")?.gross ?? 0) +
    (summary.paymentMethods.find((p) => p.key === "Mastercard")?.gross ?? 0) +
    (summary.paymentMethods.find((p) => p.key === "Amex")?.gross ?? 0);
  const transfer = summary.paymentMethods.find((p) => p.key === "Transfer")?.gross ?? 0;

  const pieData = [
    { name: t.dashboard.pmMada, value: mada, color: "#2563EB" },
    { name: t.dashboard.pmCash, value: cash, color: "#10B981" },
    { name: t.dashboard.creditCards, value: cards, color: "#F59E0B" },
    { name: t.dashboard.pmTransfer, value: transfer, color: "#64748B" },
  ].filter((row) => row.value > 0);

  const total = summary.periodSales.gross;
  const tick = dark ? "#94A3B8" : "#64748B";
  const grid = dark ? "rgba(148,163,184,0.15)" : "#E2E8F0";
  const tooltipStyle = {
    backgroundColor: dark ? "#0F2136" : "#FFFFFF",
    border: dark ? "1px solid rgba(226,232,240,0.12)" : "1px solid #E2E8F0",
    borderRadius: 12,
    color: dark ? "#E2E8F0" : "#0F172A",
  };

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="admin-exec-card flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-200/10 dark:bg-[#0F2136] lg:col-span-8">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.dashboard.chartSalesExpTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.chartSalesExpSub}
          </p>
        </div>
        <div className="h-[240px] w-full min-w-0" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={grid} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: tick }} interval={0} />
              <YAxis tick={{ fontSize: 11, fill: tick }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => money(Number(value ?? 0))} />
              <Legend wrapperStyle={{ color: dark ? "#CBD5E1" : "#475569" }} />
              <Bar dataKey="sales" name={t.dashboard.legendSales} fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="expenses"
                name={t.dashboard.legendExpenses}
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="admin-exec-card flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-200/10 dark:bg-[#0F2136] lg:col-span-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {t.dashboard.chartMixTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.chartMixSub}
          </p>
        </div>
        <div className="relative mx-auto my-2 h-[240px] w-full min-w-0" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData.length ? pieData : [{ name: "—", value: 1, color: dark ? "#334155" : "#CBD5E1" }]}
                dataKey="value"
                nameKey="name"
                innerRadius={58}
                outerRadius={82}
                paddingAngle={2}
              >
                {(pieData.length ? pieData : [{ color: dark ? "#334155" : "#CBD5E1" }]).map(
                  (entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ),
                )}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => money(Number(value ?? 0))} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t.dashboard.donutTotal}
            </span>
            <span className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {total >= 1000 ? `${(total / 1000).toFixed(1)}K` : money(total)}
            </span>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">SAR</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {pieData.map((row) => {
            const pct = total > 0 ? Math.round((row.value / total) * 100) : 0;
            return (
              <div
                key={row.name}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-200/10 dark:bg-[#0A1624]/60"
              >
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />
                  <span className="truncate">{row.name}</span>
                </span>
                <span className="font-bold tabular-nums text-slate-800 dark:text-slate-200" dir="ltr">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

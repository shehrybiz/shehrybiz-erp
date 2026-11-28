"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { formatBytes } from "@/lib/format-bytes";
import type { DashboardSummary, ExpiryPreviewItem } from "./types";

type StoragePayload = {
  databaseBytes: number | null;
  databaseLimitBytes: number;
  filesBytes: number | null;
  filesLimitBytes: number;
};

export function ExpiryWorkforceRow({ summary }: { summary: DashboardSummary }) {
  const { t } = useLanguage();
  const [storageLabel, setStorageLabel] = useState(t.dashboard.storageHealthValue);
  const [storageWarn, setStorageWarn] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/storage")
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as StoragePayload;
      })
      .then((usage) => {
        if (!active) return;
        if (!usage) {
          setStorageLabel(t.dashboard.storageHealthValue);
          setStorageWarn(false);
          return;
        }
        const r2 =
          usage.filesBytes === null
            ? "—"
            : `${formatBytes(usage.filesBytes)} / ${formatBytes(usage.filesLimitBytes)}`;
        const db =
          usage.databaseBytes === null
            ? "—"
            : `${formatBytes(usage.databaseBytes)} / ${formatBytes(usage.databaseLimitBytes)}`;
        setStorageLabel(
          t.dashboard.storageHealthLive.replace("{r2}", r2).replace("{db}", db),
        );
        const r2Hot =
          usage.filesBytes !== null &&
          usage.filesLimitBytes > 0 &&
          usage.filesBytes / usage.filesLimitBytes >= 0.75;
        const dbHot =
          usage.databaseBytes !== null &&
          usage.databaseLimitBytes > 0 &&
          usage.databaseBytes / usage.databaseLimitBytes >= 0.75;
        setStorageWarn(r2Hot || dbHot);
      })
      .catch(() => {
        if (!active) return;
        setStorageLabel(t.dashboard.storageHealthValue);
        setStorageWarn(false);
      });
    return () => {
      active = false;
    };
  }, [t.dashboard.storageHealthLive, t.dashboard.storageHealthValue]);

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="admin-exec-card rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-200/10 dark:bg-[#0F2136] lg:col-span-7">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t.dashboard.expiryRadarTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.expiryRadarSub}
            </p>
          </div>
          <Link href="/alerts" className="text-xs font-bold text-sky-600 hover:underline dark:text-sky-400">
            {t.dashboard.viewAll}
          </Link>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ToneCard label={t.dashboard.toneRed} value={summary.expiry.red} tone="rose" />
          <ToneCard label={t.dashboard.toneOrange} value={summary.expiry.orange} tone="orange" />
          <ToneCard label={t.dashboard.toneYellow} value={summary.expiry.yellow} tone="amber" />
          <ToneCard label={t.dashboard.toneGreen} value={summary.expiry.green} tone="emerald" />
        </div>
        <div className="space-y-2 text-xs">
          {summary.expiryPreview.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-500 dark:border-slate-200/10 dark:bg-[#0A1624]/50 dark:text-slate-400">
              {t.dashboard.emptyAlerts}
            </p>
          ) : (
            summary.expiryPreview.map((row) => (
              <Link
                key={row.id}
                href={row.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 transition hover:bg-slate-100 dark:border-slate-200/10 dark:bg-[#0A1624]/45 dark:hover:bg-[#162D47]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`size-2 shrink-0 rounded-full ${dotClass(row.tone)}`} />
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                    {row.label}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${pillClass(row.tone)}`}
                >
                  {row.daysLabel}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>

      <div className="admin-exec-card flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-200/10 dark:bg-[#0F2136] lg:col-span-5">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t.dashboard.workforceTitle}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              <span className="tabular-nums">{summary.people.pendingApprovals}</span>{" "}
              {t.dashboard.pendingQueue}
            </span>
          </div>
          <div className="mb-5 grid grid-cols-3 gap-2.5">
            <Stat
              label={t.dashboard.activeEmployees}
              value={summary.people.active}
              color="text-emerald-600 dark:text-emerald-400"
            />
            <Stat
              label={t.dashboard.inactiveEmployees}
              value={summary.people.inactive}
              color="text-slate-700 dark:text-slate-200"
            />
            <Stat
              label={t.dashboard.externalEmployees}
              value={summary.people.external}
              color="text-sky-600 dark:text-sky-400"
            />
          </div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {t.dashboard.awaitingSalaryTitle}
          </p>
          <div className="space-y-2 text-xs">
            {summary.pendingPreview.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-500 dark:border-slate-200/10 dark:bg-[#0A1624]/50 dark:text-slate-400">
                {t.dashboard.emptyPending}
              </p>
            ) : (
              summary.pendingPreview.map((row, index) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-800 dark:text-slate-100">{row.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.detail}</p>
                  </div>
                  <Link
                    href="/approvals"
                    className={
                      index === 0
                        ? "shrink-0 rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] px-3 py-1.5 text-[11px] font-bold text-[#0A1624]"
                        : "shrink-0 rounded-lg border border-amber-500/40 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300"
                    }
                  >
                    {t.dashboard.reviewBtn}
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3.5 text-[11px] dark:border-slate-200/10">
          <span className="font-medium text-slate-500">{t.dashboard.storageHealth}</span>
          <span
            className={`font-bold tabular-nums ${
              storageWarn
                ? "text-amber-600 dark:text-amber-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {storageLabel}
          </span>
        </div>
      </div>
    </section>
  );
}

function ToneCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "rose" | "orange" | "amber" | "emerald";
}) {
  const map = {
    rose: "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-500/30 dark:text-rose-300",
    orange:
      "bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-950/40 dark:border-orange-500/30 dark:text-orange-300",
    amber:
      "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/35 dark:border-amber-500/30 dark:text-amber-300",
    emerald:
      "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-500/30 dark:text-emerald-300",
  }[tone];
  return (
    <div className={`rounded-xl border p-3 ${map}`}>
      <p className="text-[11px] font-bold">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-200/10 dark:bg-[#0A1624]/55">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-extrabold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}

function dotClass(tone: ExpiryPreviewItem["tone"]) {
  return {
    red: "bg-rose-400",
    orange: "bg-orange-400",
    yellow: "bg-amber-400",
    green: "bg-emerald-400",
  }[tone];
}

function pillClass(tone: ExpiryPreviewItem["tone"]) {
  return {
    red: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    orange: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
    yellow: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  }[tone];
}

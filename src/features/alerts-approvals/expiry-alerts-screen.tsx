"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";
import { useExportLoadState, useRegisterPageExport } from "@/features/printing/export-context";
import { TONE_CLASS, type ExpiryTone } from "@/lib/expiry";
import { EXPORT_LIST_CAP } from "@/lib/list-page";
import { listExpiryAlerts, listExpiryAlertsForExport } from "./alerts-api";
import type { AlertEntityKind, ExpiryAlertItem } from "./alerts-types";

type ToneFilter = ExpiryTone | "all";
type KindFilter = AlertEntityKind | "all";

export function ExpiryAlertsScreen() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<ExpiryAlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toneFilter, setToneFilter] = useState<ToneFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [query, setQuery] = useState("");
  const [exportRows, setExportRows] = useState<ExpiryAlertItem[]>([]);
  const [exportTruncated, setExportTruncated] = useState(false);
  const {
    ready: exportReady,
    error: exportError,
    begin: beginExportLoad,
    loaded: markExportLoaded,
    fail: markExportFailed,
  } = useExportLoadState();

  useEffect(() => {
    let active = true;
    listExpiryAlerts()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch(() => {
        if (active) setError(t.alerts.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.alerts.loadError]);

  useEffect(() => {
    let active = true;
    beginExportLoad();
    listExpiryAlertsForExport()
      .then((result) => {
        if (!active) return;
        setExportRows(result.rows);
        setExportTruncated(result.truncated);
        markExportLoaded();
      })
      .catch(() => {
        if (!active) return;
        setExportRows([]);
        setExportTruncated(false);
        markExportFailed();
      });
    return () => {
      active = false;
    };
  }, [beginExportLoad, markExportFailed, markExportLoaded]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (toneFilter !== "all" && row.tone !== toneFilter) return false;
      if (kindFilter !== "all" && row.entityKind !== kindFilter) return false;
      if (!needle) return true;
      return [row.entityLabel, row.entityCode, row.expiryDate, row.docLabelKey]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [kindFilter, query, rows, toneFilter]);

  const exportVisible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return exportRows.filter((row) => {
      if (toneFilter !== "all" && row.tone !== toneFilter) return false;
      if (kindFilter !== "all" && row.entityKind !== kindFilter) return false;
      if (!needle) return true;
      return [row.entityLabel, row.entityCode, row.expiryDate, row.docLabelKey]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [exportRows, kindFilter, query, toneFilter]);

  const counts = useMemo(() => {
    const base = { red: 0, orange: 0, yellow: 0, green: 0, none: 0 };
    for (const row of rows) base[row.tone] += 1;
    return base;
  }, [rows]);

  function docLabel(key: ExpiryAlertItem["docLabelKey"]): string {
    return t.alerts[key];
  }

  function kindLabel(kind: AlertEntityKind): string {
    if (kind === "employee") return t.alerts.kindEmployee;
    if (kind === "shop") return t.alerts.kindShop;
    return t.alerts.kindVehicle;
  }

  function daysLabel(days: number): string {
    if (days < 0) return t.alerts.expiredDays.replace("{n}", String(Math.abs(days)));
    if (days === 0) return t.alerts.expiresToday;
    return t.alerts.inDays.replace("{n}", String(days));
  }

  function toneLabel(tone: ExpiryTone): string {
    if (tone === "red") return t.alerts.toneRed;
    if (tone === "orange") return t.alerts.toneOrange;
    if (tone === "yellow") return t.alerts.toneYellow;
    if (tone === "green") return t.alerts.toneGreen;
    return "";
  }

  useRegisterPageExport(
    () => exportReady ? ({
      title: t.alerts.title,
      filename: "expiry-alerts",
      columns: [
        { key: "kind", header: t.alerts.colKind },
        { key: "name", header: t.alerts.colName },
        { key: "code", header: t.alerts.colCode },
        { key: "doc", header: t.alerts.colDoc },
        { key: "expiry", header: t.alerts.colExpiry },
        { key: "days", header: t.alerts.colDays },
        { key: "tone", header: t.alerts.colTone },
      ],
      rows: exportVisible.map((row) => ({
        kind: kindLabel(row.entityKind),
        name: row.entityLabel,
        code: row.entityCode,
        doc: docLabel(row.docLabelKey),
        expiry: row.expiryDate,
        days: daysLabel(row.days),
        tone: toneLabel(row.tone),
      })),
    }) : null,
    undefined,
    () => exportError,
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{t.alerts.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.alerts.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", t.alerts.filterAll],
            ["red", `${t.alerts.toneRed} (${counts.red})`],
            ["orange", `${t.alerts.toneOrange} (${counts.orange})`],
            ["yellow", `${t.alerts.toneYellow} (${counts.yellow})`],
            ["green", `${t.alerts.toneGreen} (${counts.green})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setToneFilter(value)}
            className={`min-h-11 rounded-xl border px-3 text-sm font-medium ${
              toneFilter === value
                ? "border-[var(--erp-primary)] bg-[var(--erp-primary)] text-white"
                : "border-[var(--erp-border)] bg-white text-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.alerts.search}
          aria-label={t.alerts.search}
          className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2 sm:max-w-md"
        />
        <select
          value={kindFilter}
          onChange={(event) => setKindFilter(event.target.value as KindFilter)}
          className="min-h-11 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2"
        >
          <option value="all">{t.alerts.kindAll}</option>
          <option value="employee">{t.alerts.kindEmployee}</option>
          <option value="shop">{t.alerts.kindShop}</option>
          <option value="vehicle">{t.alerts.kindVehicle}</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {exportTruncated ? (
        <p className="text-sm text-amber-700">
          {t.common.exportTruncated.replace("{n}", String(EXPORT_LIST_CAP))}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {rows.length === 0 ? t.alerts.empty : t.alerts.emptySearch}
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map((row) => (
            <Link
              key={row.id}
              href={row.href}
              className={`flex min-h-11 flex-col gap-1 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${TONE_CLASS[row.tone]}`}
            >
              <span>
                <span className="block text-base font-semibold">
                  {row.entityLabel}
                  {row.entityCode ? (
                    <span className="ms-2 font-mono text-xs opacity-80">{row.entityCode}</span>
                  ) : null}
                </span>
                <span className="text-sm">
                  {kindLabel(row.entityKind)} · {docLabel(row.docLabelKey)}
                </span>
              </span>
              <span className="text-sm tabular-nums font-semibold">
                {row.expiryDate} · {daysLabel(row.days)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

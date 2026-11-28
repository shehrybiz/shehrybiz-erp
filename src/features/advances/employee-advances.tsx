"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { archiveAdvance, listAdvances } from "./api";
import type { Advance, AdvanceMethod } from "./types";

const METHOD_KEY = {
  Cash: "methodCash",
  Card: "methodCard",
  Transfer: "methodTransfer",
} as const;

function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export function EmployeeAdvances({ employeeId }: { employeeId: string }) {
  const { t } = useLanguage();
  const [rows, setRows] = useState<Advance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    listAdvances({ employeeId })
      .then((list) => {
        if (active) setRows(list);
      })
      .catch(() => {
        if (active) setError(t.advances.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [employeeId, t.advances.loadError]);

  async function onArchive(id: string) {
    setSaving(true);
    setError(null);
    try {
      await archiveAdvance(id);
      setRows((current) => current.filter((row) => row.id !== id));
      setArchiveId(null);
      setSaving(false);
    } catch {
      setError(t.advances.archiveError);
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-[var(--erp-border)] bg-white p-5">
      <h3 className="text-lg font-semibold text-slate-900">{t.advances.title}</h3>
      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">{t.advances.empty}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[var(--erp-border)] px-3 py-2">
              <span className="text-sm text-slate-700">
                <span className="tabular-nums">{row.advance_date}</span>
                {" · "}
                {t.advances[METHOD_KEY[row.payment_method as AdvanceMethod]]}{" "}
                <span className="font-semibold tabular-nums">{money(row.amount)}</span>
                {row.notes ? ` · ${row.notes}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setArchiveId(row.id)}
                className="min-h-11 rounded-xl border border-amber-300 px-3 text-sm font-medium text-amber-800"
              >
                {t.advances.archive}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {archiveId && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-900">{t.advances.archiveTitle}</p>
          <p className="text-sm text-amber-800">{t.advances.archiveBody}</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setArchiveId(null)} className="min-h-11 rounded-xl border border-[var(--erp-border)] bg-white px-4 text-sm font-medium text-slate-700">
              {t.advances.cancel}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void onArchive(archiveId)}
              className="min-h-11 rounded-xl bg-amber-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {t.advances.archive}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { listSalesMethodSettings, updateSalesMethodSettings } from "./api";
import type { SalesMethodSettings } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base tabular-nums text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

type EditorRow = SalesMethodSettings & { rateText: string };

export function CommissionsPanel() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<EditorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listSalesMethodSettings()
      .then((list) => {
        if (!active) return;
        setRows(list.map((row) => ({ ...row, rateText: String(row.commission_rate) })));
      })
      .catch(() => {
        if (active) setError(t.settings.commissionsLoadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.settings.commissionsLoadError]);

  function patch(id: string, patchValue: Partial<EditorRow>) {
    setSavedId(null);
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patchValue } : row)));
  }

  async function onSave(row: EditorRow) {
    const rate = Number(row.rateText);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setError(t.settings.commissionInvalid);
      return;
    }
    setSavingId(row.id);
    setError(null);
    try {
      const saved = await updateSalesMethodSettings(row.id, {
        commission_rate: rate,
        apply_commission_vat: row.apply_commission_vat,
        is_active: row.is_active,
      });
      setRows((current) =>
        current.map((item) =>
          item.id === row.id ? { ...saved, rateText: String(saved.commission_rate) } : item,
        ),
      );
      setSavedId(row.id);
      setSavingId(null);
    } catch {
      setError(t.settings.commissionsSaveError);
      setSavingId(null);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">{t.common.loading}</p>;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t.settings.tabCommissions}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.settings.commissionsSubtitle}</p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {t.settings.commissionsEmpty}
        </p>
      ) : (
        <div className="grid gap-3">
          {rows.map((row) => (
            <article
              key={row.id}
              className="space-y-3 rounded-xl border border-[var(--erp-border)] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">{row.name}</h3>
                {savedId === row.id ? (
                  <span className="text-sm text-emerald-700">{t.settings.commissionSaved}</span>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">{t.settings.commissionRate}</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={row.rateText}
                    onChange={(event) => patch(row.id, { rateText: event.target.value })}
                    className={fieldClass}
                  />
                </label>
                <label className="flex min-h-11 items-end gap-3 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={row.apply_commission_vat}
                    onChange={(event) => patch(row.id, { apply_commission_vat: event.target.checked })}
                    className="size-5 rounded border-[var(--erp-border)]"
                  />
                  {t.settings.applyVat}
                </label>
                <label className="flex min-h-11 items-end gap-3 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={row.is_active}
                    onChange={(event) => patch(row.id, { is_active: event.target.checked })}
                    className="size-5 rounded border-[var(--erp-border)]"
                  />
                  {t.settings.methodActive}
                </label>
              </div>
              <button
                type="button"
                onClick={() => void onSave(row)}
                disabled={savingId === row.id}
                className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {savingId === row.id ? t.common.loading : t.settings.save}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

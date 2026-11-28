"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import {
  defaultLabelPrintSettings,
  getLabelPrintSettings,
  saveLabelPrintSettings,
} from "./api";
import type { LabelPrintMode, LabelPrintSettings } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base tabular-nums text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function LabelsPanel() {
  const { t } = useLanguage();
  const [row, setRow] = useState<LabelPrintSettings>(defaultLabelPrintSettings());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    getLabelPrintSettings()
      .then((data) => {
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError(t.settings.labelsLoadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.settings.labelsLoadError]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!(row.width_mm > 0) || !(row.height_mm > 0)) {
      setError(t.settings.labelsInvalid);
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const next = await saveLabelPrintSettings(
        {
          mode: row.mode,
          width_mm: row.width_mm,
          height_mm: row.height_mm,
          name_highlight_style: row.name_highlight_style || "bold",
        },
        row.id || undefined,
      );
      setRow(next);
      setSaved(true);
      setSaving(false);
    } catch {
      setError(t.settings.labelsSaveError);
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">{t.common.loading}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-[var(--erp-border)] bg-white p-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t.settings.tabLabels}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.settings.labelsSubtitle}</p>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-slate-700">{t.settings.labelMode}</span>
        <select
          value={row.mode}
          onChange={(event) =>
            setRow((current) => ({
              ...current,
              mode: event.target.value as LabelPrintMode,
            }))
          }
          className={fieldClass}
        >
          <option value="a4_33">{t.settings.labelModeA4}</option>
          <option value="thermal">{t.settings.labelModeThermal}</option>
        </select>
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.labelWidth}</span>
          <input
            inputMode="decimal"
            value={String(row.width_mm)}
            onChange={(event) =>
              setRow((current) => ({
                ...current,
                width_mm: Number(event.target.value) || 0,
              }))
            }
            className={fieldClass}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.labelHeight}</span>
          <input
            inputMode="decimal"
            value={String(row.height_mm)}
            onChange={(event) =>
              setRow((current) => ({
                ...current,
                height_mm: Number(event.target.value) || 0,
              }))
            }
            className={fieldClass}
          />
        </label>
      </div>

      <p className="text-sm text-slate-500">{t.settings.labelHighlightNote}</p>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {saved ? <p className="text-sm text-emerald-700">{t.settings.labelsSaved}</p> : null}

      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? t.common.loading : t.settings.save}
      </button>
    </form>
  );
}

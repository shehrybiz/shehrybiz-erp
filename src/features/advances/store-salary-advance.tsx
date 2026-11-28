"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import {
  archiveAdvance,
  currentAdvanceDate,
  getAssignedShopId,
  listAdvances,
  listShopEmployees,
  saveAdvance,
} from "./api";
import { ADVANCE_METHODS, type Advance, type AdvanceEmployee, type AdvanceMethod } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

const METHOD_KEY = {
  Cash: "methodCash",
  Card: "methodCard",
  Transfer: "methodTransfer",
} as const;

function money(value: number): string {
  return (Number.isFinite(value) ? value : 0).toFixed(2);
}

export function StoreSalaryAdvance() {
  const { t, dir } = useLanguage();
  const [storeId, setStoreId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [employees, setEmployees] = useState<AdvanceEmployee[]>([]);
  const [advances, setAdvances] = useState<Advance[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [method, setMethod] = useState<AdvanceMethod>("Cash");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [missingShop, setMissingShop] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [archiveId, setArchiveId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getAssignedShopId(), currentAdvanceDate()])
      .then(async ([assigned, today]) => {
        if (!active) return;
        setDate(today);
        if (!assigned) {
          setMissingShop(true);
          return;
        }
        setStoreId(assigned);
        const [people, rows] = await Promise.all([
          listShopEmployees(assigned),
          listAdvances({ storeId: assigned, date: today }),
        ]);
        if (!active) return;
        setEmployees(people);
        setEmployeeId(people[0]?.id ?? "");
        setAdvances(rows);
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
  }, [t.advances.loadError]);

  async function onSubmit() {
    if (!storeId) return;
    if (!employeeId) {
      setError(t.advances.employeeRequired);
      return;
    }
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(t.advances.amountInvalid);
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const savedRow = await saveAdvance({
        employeeId,
        storeId,
        amount: parsed,
        paymentMethod: method,
        notes,
      });
      setAdvances((current) => [savedRow, ...current]);
      setAmount("");
      setNotes("");
      setSaved(true);
      setSaving(false);
    } catch {
      setError(t.advances.saveError);
      setSaving(false);
    }
  }

  async function onArchive(id: string) {
    setSaving(true);
    setError(null);
    try {
      await archiveAdvance(id);
      setAdvances((current) => current.filter((row) => row.id !== id));
      setArchiveId(null);
      setSaving(false);
    } catch {
      setError(t.advances.archiveError);
      setSaving(false);
    }
  }

  function employeeName(person: AdvanceEmployee | null): string {
    if (!person) return "—";
    const name = dir === "rtl" && person.name_ar ? person.name_ar : person.name_en;
    return person.employee_code ? `${person.employee_code} · ${name}` : name;
  }

  return (
    <div className="space-y-4">
      <Link
        href="/home"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700"
      >
        <ArrowLeft className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
        {t.common.back}
      </Link>
      <div className="space-y-4 rounded-xl border border-[var(--erp-border)] bg-white p-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{t.store.tiles.salaryAdvance}</h1>
          <p className="mt-1 text-sm tabular-nums text-slate-500">
            {t.advances.today}: {date || "—"}
          </p>
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.advances.noShop}</p>
        ) : (
          <>
            {employees.length === 0 ? (
              <p className="text-sm text-slate-600">{t.advances.noEmployees}</p>
            ) : (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">{t.advances.employee}</span>
                  <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className={fieldClass}>
                    {employees.map((person) => (
                      <option key={person.id} value={person.id}>
                        {employeeName(person)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">{t.advances.method}</span>
                  <select
                    value={method}
                    onChange={(event) => setMethod(event.target.value as AdvanceMethod)}
                    className={fieldClass}
                  >
                    {ADVANCE_METHODS.map((item) => (
                      <option key={item} value={item}>
                        {t.advances[METHOD_KEY[item]]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">{t.advances.amount}</span>
                  <input
                    inputMode="decimal"
                    value={amount}
                    placeholder="0.00"
                    onChange={(event) => setAmount(event.target.value)}
                    className={`${fieldClass} tabular-nums`}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">{t.advances.notes}</span>
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 py-2 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2"
                  />
                </label>
                {saved && <p className="text-sm text-emerald-700">{t.advances.saved}</p>}
                {error && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void onSubmit()}
                  disabled={saving}
                  className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? t.common.loading : t.advances.save}
                </button>
              </div>
            )}
            <div className="space-y-2 border-t border-[var(--erp-border)] pt-4">
              {advances.length === 0 ? (
                <p className="text-sm text-slate-500">{t.advances.emptyToday}</p>
              ) : (
                advances.map((row) => (
                  <div key={row.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[var(--erp-border)] px-3 py-2">
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{employeeName(row.employee)}</span>
                      <span className="text-sm tabular-nums text-slate-600">
                        {t.advances[METHOD_KEY[row.payment_method]]} {money(row.amount)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setArchiveId(row.id)}
                      className="min-h-11 rounded-xl border border-amber-300 px-3 text-sm font-medium text-amber-800"
                    >
                      {t.advances.archive}
                    </button>
                  </div>
                ))
              )}
            </div>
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
          </>
        )}
      </div>
    </div>
  );
}

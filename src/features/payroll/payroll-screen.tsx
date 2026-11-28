"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useRegisterPageExport } from "@/features/printing/export-context";
import { getInstitutionSettings } from "@/features/settings-system/api";
import { whatsAppUrl } from "@/features/dashboard/calc";
import { buildDrafts, listSavedPayroll, savePayroll } from "./api";
import {
  csvEscape,
  excelText,
  money,
  netPay,
  parseMoney,
  round2,
} from "./calc";
import {
  buildSalarySlipWhatsAppText,
  logSalaryNotification,
} from "./notification-logs";
import { downloadSalarySlipPdf } from "./slip-pdf";
import type { PayrollDraft } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

type EditorRow = {
  employeeId: string;
  employeeCode: string | null;
  nameEn: string;
  nameAr: string | null;
  iqama: string | null;
  bank: string | null;
  bankCode: string | null;
  iban: string | null;
  phone: string | null;
  email: string | null;
  payrollId: string | null;
  base: string;
  bonus: string;
  advances: string;
  deductions: string;
  saved: boolean;
};

const MONTH_KEYS = [
  "month1",
  "month2",
  "month3",
  "month4",
  "month5",
  "month6",
  "month7",
  "month8",
  "month9",
  "month10",
  "month11",
  "month12",
] as const;

function toEditor(row: PayrollDraft): EditorRow {
  return {
    employeeId: row.employeeId,
    employeeCode: row.employeeCode,
    nameEn: row.nameEn,
    nameAr: row.nameAr,
    iqama: row.iqama,
    bank: row.bank,
    bankCode: row.bankCode,
    iban: row.iban,
    phone: row.phone,
    email: row.email,
    payrollId: row.payrollId,
    base: money(row.base),
    bonus: money(row.bonus),
    advances: money(row.advances),
    deductions: money(row.deductions),
    saved: row.saved,
  };
}

function mudadIncomplete(rows: EditorRow[]): number {
  return rows.filter((row) => !row.bankCode?.trim() || !row.iban?.trim()).length;
}

type PayrollScreenProps = {
  initialYear: string;
  initialMonth: string;
};

export function PayrollScreen({ initialYear, initialMonth }: PayrollScreenProps) {
  const { t, dir } = useLanguage();
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [rows, setRows] = useState<EditorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [slippingId, setSlippingId] = useState<string | null>(null);
  const [whatsappId, setWhatsappId] = useState<string | null>(null);
  const [whatsappNote, setWhatsappNote] = useState<string | null>(null);

  const periodYear = Number(year);
  const periodMonth = Number(month);
  const periodReady = Number.isInteger(periodYear) && periodYear >= 2000 && periodMonth >= 1 && periodMonth <= 12;

  useEffect(() => {
    if (!periodReady) return;
    let active = true;
    listSavedPayroll(periodYear, periodMonth)
      .then((list) => {
        if (active) setRows(list.map(toEditor));
      })
      .catch(() => {
        if (active) setError(t.payroll.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [periodMonth, periodReady, periodYear, t.payroll.loadError]);

  function beginPeriodChange(nextYear: string, nextMonth: string) {
    setLoading(true);
    setError(null);
    setSaved(false);
    setYear(nextYear);
    setMonth(nextMonth);
  }

  function patch(employeeId: string, field: "base" | "bonus" | "advances" | "deductions", value: string) {
    setSaved(false);
    setRows((current) =>
      current.map((row) =>
        row.employeeId === employeeId ? { ...row, [field]: value, saved: false } : row,
      ),
    );
  }

  async function generate() {
    if (!periodReady) return;
    setWarning(false);
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const drafts = await buildDrafts(periodYear, periodMonth);
      setRows((current) => {
        const kept = new Map(current.map((row) => [row.employeeId, row]));
        const draftIds = new Set(drafts.map((draft) => draft.employeeId));
        const merged = drafts.map((draft) => kept.get(draft.employeeId) ?? toEditor(draft));
        const extras = current.filter((row) => !draftIds.has(row.employeeId));
        return [...merged, ...extras];
      });
      setSaving(false);
    } catch {
      setError(t.payroll.loadError);
      setSaving(false);
    }
  }

  function parsedRows(): PayrollDraft[] | null {
    const next: PayrollDraft[] = [];
    for (const row of rows) {
      const base = parseMoney(row.base);
      const bonus = parseMoney(row.bonus);
      const advances = parseMoney(row.advances);
      const deductions = parseMoney(row.deductions);
      if (base === null || bonus === null || advances === null || deductions === null) return null;
      next.push({
        employeeId: row.employeeId,
        employeeCode: row.employeeCode,
        nameEn: row.nameEn,
        nameAr: row.nameAr,
        iqama: row.iqama,
        bank: row.bank,
        bankCode: row.bankCode,
        iban: row.iban,
        phone: row.phone,
        email: row.email,
        payrollId: row.payrollId,
        base,
        bonus,
        advances,
        deductions,
        saved: true,
      });
    }
    return next;
  }

  async function onSave() {
    if (!periodReady) return;
    const payload = parsedRows();
    if (!payload) {
      setError(t.payroll.amountInvalid);
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await savePayroll(periodYear, periodMonth, payload);
      const refreshed = await listSavedPayroll(periodYear, periodMonth);
      setRows(refreshed.map(toEditor));
      setSaved(true);
      setSaving(false);
    } catch {
      setError(t.payroll.saveError);
      setSaving(false);
    }
  }

  const ENGLISH_MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  async function downloadSlip(row: EditorRow) {
    if (!row.saved || !periodReady) return;
    const base = parseMoney(row.base);
    const bonus = parseMoney(row.bonus);
    const advances = parseMoney(row.advances);
    const deductions = parseMoney(row.deductions);
    if (base === null || bonus === null || advances === null || deductions === null) {
      setError(t.payroll.amountInvalid);
      return;
    }
    setSlippingId(row.employeeId);
    setError(null);
    try {
      const institution = await getInstitutionSettings();
      const code = row.employeeCode ?? row.employeeId;
      await downloadSalarySlipPdf(
        {
          employeeCode: row.employeeCode ?? "—",
          name: row.nameEn || "—",
          iqama: row.iqama ?? "—",
          period: `${ENGLISH_MONTHS[periodMonth - 1]} ${periodYear}`,
          base: money(base),
          bonus: money(bonus),
          advances: money(advances),
          deductions: money(deductions),
          net: money(netPay(base, bonus, advances, deductions)),
          filename: `salary-slip-${code}-${periodYear}-${String(periodMonth).padStart(2, "0")}.pdf`,
        },
        institution,
      );
    } catch {
      setError(t.payroll.slipError);
    } finally {
      setSlippingId(null);
    }
  }

  async function openWhatsAppSlip(row: EditorRow) {
    if (!row.saved || !periodReady) return;
    const phone = row.phone?.trim() ?? "";
    if (!phone) {
      setError(t.payroll.whatsappNoPhone);
      return;
    }
    const base = parseMoney(row.base);
    const bonus = parseMoney(row.bonus);
    const advances = parseMoney(row.advances);
    const deductions = parseMoney(row.deductions);
    if (base === null || bonus === null || advances === null || deductions === null) {
      setError(t.payroll.amountInvalid);
      return;
    }
    setWhatsappId(row.employeeId);
    setError(null);
    setWhatsappNote(null);
    try {
      const institution = await getInstitutionSettings();
      const company =
        institution?.company_name_en || institution?.company_name_ar || "ShehryBiz";
      const period = `${ENGLISH_MONTHS[periodMonth - 1]} ${periodYear}`;
      const text = buildSalarySlipWhatsAppText({
        company,
        period,
        name: row.nameEn || "—",
        employeeCode: row.employeeCode ?? "—",
        base: money(base),
        bonus: money(bonus),
        advances: money(advances),
        deductions: money(deductions),
        net: money(netPay(base, bonus, advances, deductions)),
      });
      const href = whatsAppUrl(text, phone);
      window.open(href, "_blank", "noopener,noreferrer");
      await logSalaryNotification({
        payrollId: row.payrollId,
        employeeId: row.employeeId,
        channel: "whatsapp",
        status: "opened",
        detail: `Opened wa.me for ${period}`,
      });
      setWhatsappNote(t.payroll.whatsappLogged);
    } catch {
      setError(t.payroll.whatsappError);
    } finally {
      setWhatsappId(null);
    }
  }

  function downloadCsv() {
    const payload = parsedRows();
    if (!payload) {
      setError(t.payroll.amountInvalid);
      return;
    }
    const incomplete = mudadIncomplete(rows);
    if (incomplete > 0) {
      setError(t.payroll.mudadWarning.replace("{n}", String(incomplete)));
    } else {
      setError(null);
    }
    const header = [
      "Employee ID",
      "Iqama/ID",
      "Bank Code",
      "IBAN",
      "Basic Salary",
      "Bonus/Allowances",
      "Advances",
      "Deductions",
      "Net Salary",
    ];
    const lines = payload.map((row) => {
      const basic = round2(row.base);
      const bonus = round2(row.bonus);
      const advances = round2(row.advances);
      const deductions = round2(row.deductions);
      const net = netPay(basic, bonus, advances, deductions);
      return [
        row.employeeCode ?? "",
        row.iqama ?? "",
        row.bankCode ?? "",
        row.iban ?? "",
        money(basic),
        money(bonus),
        money(advances),
        money(deductions),
        money(net),
      ]
        .map(csvEscape)
        .join(",");
    });
    const csv = [header.join(","), ...lines].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `payroll-mudad-${periodYear}-${String(periodMonth).padStart(2, "0")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const monthLabel = (value: string) => {
    const index = Number(value) - 1;
    const key = MONTH_KEYS[index];
    return key ? t.payroll[key] : value;
  };

  useRegisterPageExport(() => {
    const payload = parsedRows();
    if (!payload || payload.length === 0) return null;
    return {
      title: `${t.payroll.title} ${monthLabel(month)} ${year}`,
      filename: `payroll-mudad-${year}-${String(month).padStart(2, "0")}`,
      columns: [
        { key: "code", header: "Employee ID" },
        { key: "iqama", header: "Iqama/ID" },
        { key: "bankCode", header: "Bank Code" },
        { key: "iban", header: "IBAN" },
        { key: "name", header: t.payroll.employee },
        { key: "base", header: "Basic Salary" },
        { key: "bonus", header: "Bonus/Allowances" },
        { key: "advances", header: "Advances" },
        { key: "deductions", header: "Deductions" },
        { key: "net", header: "Net Salary" },
      ],
      rows: payload.map((row) => {
        const basic = round2(row.base);
        const bonus = round2(row.bonus);
        const advances = round2(row.advances);
        const deductions = round2(row.deductions);
        const net = netPay(basic, bonus, advances, deductions);
        return {
          code: row.employeeCode ?? "",
          iqama: excelText(row.iqama ?? ""),
          bankCode: row.bankCode ?? "",
          iban: excelText(row.iban ?? ""),
          name: row.nameEn,
          base: money(basic),
          bonus: money(bonus),
          advances: money(advances),
          deductions: money(deductions),
          net: money(net),
        };
      }),
    };
  });

  const mudadGaps = mudadIncomplete(rows);

  return (
    <div className="space-y-4">
      <Link
        href="/employees"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700"
      >
        <ArrowLeft className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
        {t.common.back}
      </Link>

      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">{t.payroll.title}</h1>
        <p className="text-sm text-slate-500">{t.payroll.subtitle}</p>
        <p className="text-sm text-slate-500">{t.payroll.whatsappHint}</p>
      </div>

      {rows.length > 0 && mudadGaps > 0 ? (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {t.payroll.mudadWarning.replace("{n}", String(mudadGaps))}
        </p>
      ) : null}

      <div className="grid gap-3 rounded-xl border border-[var(--erp-border)] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.payroll.year}</span>
          <input
            inputMode="numeric"
            value={year}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, "").slice(0, 4);
              beginPeriodChange(next, month);
            }}
            className={`${fieldClass} tabular-nums`}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.payroll.month}</span>
          <select
            value={month}
            onChange={(event) => beginPeriodChange(year, event.target.value)}
            className={fieldClass}
          >
            {MONTH_KEYS.map((key, index) => (
              <option key={key} value={String(index + 1)}>
                {t.payroll[key]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setWarning(true)}
            disabled={!periodReady || saving}
            className="min-h-11 w-full rounded-xl border border-[var(--erp-primary)] px-4 text-sm font-semibold text-[var(--erp-primary)] disabled:opacity-60"
          >
            {t.payroll.generate}
          </button>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={rows.length === 0}
            className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] px-4 text-sm font-semibold text-slate-700 disabled:opacity-60"
          >
            {t.payroll.exportCsv}
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {saved ? <p className="text-sm text-emerald-700">{t.payroll.saved}</p> : null}
      {whatsappNote ? <p className="text-sm text-emerald-700">{whatsappNote}</p> : null}

      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {t.payroll.empty}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--erp-border)] bg-white">
          <table className="min-w-[1040px] w-full text-sm">
            <thead className="bg-slate-50 text-start text-slate-600">
              <tr>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.employee}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.base}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.bonus}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.advances}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.deductions}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.net}</th>
                <th className="px-3 py-3 text-start font-medium">{t.payroll.slip}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const base = parseMoney(row.base);
                const bonus = parseMoney(row.bonus);
                const advances = parseMoney(row.advances);
                const deductions = parseMoney(row.deductions);
                const net =
                  base === null || bonus === null || advances === null || deductions === null
                    ? "—"
                    : money(netPay(base, bonus, advances, deductions));
                const name = dir === "rtl" && row.nameAr ? row.nameAr : row.nameEn;
                return (
                  <tr key={row.employeeId} className="border-t border-[var(--erp-border)]">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{name}</p>
                      <p className="text-xs text-slate-500">{row.employeeCode ?? "—"}</p>
                    </td>
                    {(["base", "bonus", "advances", "deductions"] as const).map((field) => (
                      <td key={field} className="px-3 py-3">
                        <input
                          inputMode="decimal"
                          value={row[field]}
                          onChange={(event) => patch(row.employeeId, field, event.target.value)}
                          aria-label={`${name} ${t.payroll[field]}`}
                          className="min-h-11 w-28 rounded-xl border border-[var(--erp-border)] px-3 text-base tabular-nums outline-none ring-[var(--erp-primary)] focus:ring-2"
                        />
                      </td>
                    ))}
                    <td className="px-3 py-3 font-semibold tabular-nums text-slate-900">{net}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void downloadSlip(row)}
                          disabled={!row.saved || slippingId === row.employeeId}
                          className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-semibold text-slate-700 disabled:opacity-60"
                        >
                          {t.payroll.slip}
                        </button>
                        {row.phone?.trim() ? (
                          <button
                            type="button"
                            onClick={() => void openWhatsAppSlip(row)}
                            disabled={!row.saved || whatsappId === row.employeeId}
                            className={`min-h-11 rounded-xl px-4 text-sm font-semibold disabled:opacity-60 ${
                              row.email?.trim()
                                ? "border border-[var(--erp-border)] text-slate-700"
                                : "bg-emerald-600 text-white"
                            }`}
                          >
                            {whatsappId === row.employeeId
                              ? t.common.loading
                              : t.payroll.whatsappSlip}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="border-t border-[var(--erp-border)] p-4">
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={saving}
              className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? t.common.loading : t.payroll.save}
            </button>
          </div>
        </div>
      )}

      {warning ? (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
          onClick={() => setWarning(false)}
        >
          <div
            role="alertdialog"
            aria-labelledby="payroll-warning-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--erp-border)] bg-white p-5 shadow-xl"
          >
            <h2 id="payroll-warning-title" className="text-lg font-semibold text-slate-900">
              {t.payroll.warningTitle}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {t.payroll.warningBody.replace("{period}", `${monthLabel(month)} ${year}`)}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWarning(false)}
                className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700"
              >
                {t.payroll.cancel}
              </button>
              <button
                type="button"
                onClick={() => void generate()}
                className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white"
              >
                {t.payroll.continue}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

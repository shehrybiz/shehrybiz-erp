"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { getEmployee } from "./api";
import { bankOptionLabel } from "./saudi-banks";
import { EmployeePhotoSlot } from "./employee-card";
import { ArchiveEmployeeDialog, EmployeeFormDialog } from "./employee-dialogs";
import { EmployeeAdvances } from "@/features/advances/employee-advances";
import { EmployeeTransfers } from "@/features/transfers/employee-transfers";
import type { Employee } from "./types";

export function EmployeeDetails({ id }: { id: string }) {
  const { t, dir } = useLanguage();
  const router = useRouter();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    let active = true;
    getEmployee(id)
      .then((row) => {
        if (!active) return;
        setEmployee(row);
        if (!row) setError(t.employees.notFound);
      })
      .catch(() => {
        if (active) setError(t.employees.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, t.employees.loadError, t.employees.notFound]);

  if (loading) {
    return <p className="text-sm text-slate-500">{t.common.loading}</p>;
  }

  if (!employee) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error ?? t.employees.notFound}
        </p>
      </div>
    );
  }

  const statusLabel =
    employee.employment_status === "active"
      ? t.employees.statusActive
      : employee.employment_status === "inactive"
        ? t.employees.statusInactive
        : t.employees.statusTerminated;

  const facts = [
    [t.employees.shop, employee.store ? `${employee.store.store_code ?? ""} ${employee.store.name_en}`.trim() : null],
    [t.employees.job, employee.job_position],
    [t.employees.status, statusLabel],
    [t.employees.phone, employee.phone],
    [t.employees.email, employee.email],
    [t.employees.address, employee.address],
    [t.employees.iqama, employee.iqama_number],
    [t.employees.joining, employee.date_of_joining],
    [t.employees.iqamaExpiry, employee.saudi_id_expiry],
    [t.employees.baladiyaExpiry, employee.baladiya_expiry],
    [t.employees.bankCode, bankOptionLabel(employee.bank_code, dir === "rtl") || null],
    [t.employees.bank, employee.bank_name],
    [t.employees.iban, employee.iban],
    [t.employees.external, employee.is_external ? t.employees.external : null],
    [t.employees.employer, employee.external_employer_name],
    [t.employees.employerPhone, employee.external_employer_phone],
    [t.employees.careOf, employee.care_of_details],
  ] as const;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackLink />
      <article className="space-y-5 rounded-xl border border-[var(--erp-border)] bg-white p-5">
        <EmployeePhotoSlot
          photoKey={employee.photo_key}
          name={employee.name_en}
        />
        <div className="space-y-2">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">{employee.name_en}</h2>
          {employee.name_ar && <p className="text-lg text-slate-600">{employee.name_ar}</p>}
          <span className="inline-flex rounded-lg bg-slate-100 px-2 py-1 font-mono text-sm tabular-nums text-slate-700">
            {t.employees.code}: {employee.employee_code ?? "—"}
          </span>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {facts.map(([label, value]) =>
            value ? (
              <div key={label}>
                <dt className="text-slate-500">{label}</dt>
                <dd className="mt-1 font-medium text-slate-900">{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700"
          >
            {t.employees.edit}
          </button>
          <button
            type="button"
            onClick={() => setArchiving(true)}
            className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-medium text-red-700"
          >
            {t.employees.archive}
          </button>
        </div>
      </article>
      <EmployeeAdvances employeeId={employee.id} />
      <EmployeeTransfers employeeId={employee.id} />
      {editing && (
        <EmployeeFormDialog
          employee={employee}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setEmployee(saved);
            setEditing(false);
          }}
        />
      )}
      {archiving && (
        <ArchiveEmployeeDialog
          employee={employee}
          onClose={() => setArchiving(false)}
          onArchived={() => router.replace("/employees")}
        />
      )}
    </div>
  );
}

function BackLink() {
  const { t, dir } = useLanguage();
  return (
    <Link
      href="/employees"
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700"
    >
      <ArrowLeft className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
      {t.common.back}
    </Link>
  );
}

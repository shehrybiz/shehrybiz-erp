"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CreditCard, Mail, MessageCircle, Pencil, PieChart, Trash2 } from "lucide-react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import { mailUrl, whatsAppUrl } from "./api";
import { IdCardDialog } from "./id-card-dialog";
import type { Employee } from "./types";

const actionClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--erp-border)] bg-white";

export function EmployeePhotoSlot({
  photoKey,
  name,
  variant = "wide",
}: {
  photoKey?: string | null;
  name: string;
  variant?: "card" | "wide";
}) {
  const { t } = useLanguage();
  const isCard = variant === "card";

  return (
    <div
      className={
        isCard
          ? "mx-auto aspect-square w-[168px] overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50"
          : "overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50"
      }
    >
      <PrivateR2Image
        objectKey={photoKey}
        alt={name}
        className={isCard ? "h-full w-full object-cover" : "h-36 w-full object-cover"}
        fallback={
          <div
            className={
              isCard
                ? "flex h-full items-center justify-center px-3 text-center text-sm text-slate-500"
                : "flex h-36 items-center justify-center border border-dashed border-[var(--erp-border)] px-4 text-center text-sm text-slate-500"
            }
          >
            {t.employees.photoPending}
          </div>
        }
      />
    </div>
  );
}

function ActionAnchor({
  href,
  label,
  className,
  children,
}: {
  href: string | null;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const classes = `${actionClass} ${className ?? ""}`;
  if (!href) {
    return (
      <button type="button" disabled aria-label={label} title={label} className={`${classes} opacity-40`}>
        {children}
      </button>
    );
  }
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className={classes}
    >
      {children}
    </a>
  );
}

export function EmployeeCard({
  employee,
  onEdit,
  onArchive,
}: {
  employee: Employee;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const { t, dir } = useLanguage();
  const [idCardOpen, setIdCardOpen] = useState(false);
  const status = employee.employment_status;
  const displayName =
    dir === "rtl" && employee.name_ar ? employee.name_ar : employee.name_en;
  const statusLabel =
    status === "active"
      ? t.employees.active
      : status === "inactive"
        ? t.employees.inactive
        : t.employees.statusTerminated;
  const statusClass =
    status === "active"
      ? "bg-emerald-50 text-emerald-700"
      : status === "inactive"
        ? "bg-slate-100 text-slate-600"
        : "bg-amber-50 text-amber-800";

  return (
    <article className="flex flex-col items-center gap-4 rounded-xl border border-[var(--erp-border)] bg-white p-5 text-center">
      <span className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
        {statusLabel}
      </span>

      <EmployeePhotoSlot
        photoKey={employee.photo_key}
        name={displayName}
        variant="card"
      />

      <div className="w-full space-y-1.5">
        <p className="font-mono text-sm tabular-nums text-slate-800">
          {employee.employee_code ?? "—"}
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{displayName}</h2>
        {dir !== "rtl" && employee.name_ar ? (
          <p className="text-sm text-slate-500">{employee.name_ar}</p>
        ) : null}
        {dir === "rtl" && employee.name_en && employee.name_ar ? (
          <p className="text-sm text-slate-500">{employee.name_en}</p>
        ) : null}
        {employee.phone ? (
          <p className="text-sm tabular-nums lowercase text-slate-700">{employee.phone}</p>
        ) : null}
        {employee.email ? (
          <p className="truncate text-sm lowercase text-slate-700" dir="ltr">
            {employee.email}
          </p>
        ) : null}
        {employee.iqama_number ? (
          <p className="text-sm tabular-nums lowercase text-slate-700">
            {employee.iqama_number}
          </p>
        ) : null}
      </div>

      <div className="mt-auto grid w-full grid-cols-3 gap-2">
        <ActionAnchor
          href={whatsAppUrl(employee.phone)}
          label={t.employees.whatsapp}
          className="text-[#25D366]"
        >
          <MessageCircle className="size-5" />
        </ActionAnchor>
        <ActionAnchor
          href={mailUrl(employee.email)}
          label={t.employees.emailAction}
          className="text-[#EA4335]"
        >
          <Mail className="size-5" />
        </ActionAnchor>
        <button
          type="button"
          onClick={onEdit}
          aria-label={t.employees.edit}
          title={t.employees.edit}
          className={`${actionClass} text-sky-500`}
        >
          <Pencil className="size-5" />
        </button>
        <Link
          href={`/employees/${employee.id}`}
          aria-label={t.employees.details}
          title={t.employees.details}
          className={`${actionClass} text-amber-500`}
        >
          <PieChart className="size-5" />
        </Link>
        <button
          type="button"
          onClick={() => setIdCardOpen(true)}
          aria-label={t.employees.idCard}
          title={t.employees.idCard}
          className={`${actionClass} text-blue-600`}
        >
          <CreditCard className="size-5" />
        </button>
        <button
          type="button"
          onClick={onArchive}
          aria-label={t.employees.archive}
          title={t.employees.archive}
          className={`${actionClass} border-red-200 text-red-600`}
        >
          <Trash2 className="size-5" />
        </button>
      </div>

      {idCardOpen ? <IdCardDialog employee={employee} onClose={() => setIdCardOpen(false)} /> : null}
    </article>
  );
}

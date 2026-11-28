"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import {
  getAssignedShopId,
  listStatusEmployees,
  listTransferShops,
  listTransfersForStore,
  transferEmployee,
  updateEmployeeStatus,
} from "./api";
import type { EmployeeTransfer, TransferEmployee, TransferShop } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function StoreTransferStatus() {
  const { t, dir } = useLanguage();
  const [storeId, setStoreId] = useState<string | null>(null);
  const [shops, setShops] = useState<TransferShop[]>([]);
  const [employees, setEmployees] = useState<TransferEmployee[]>([]);
  const [history, setHistory] = useState<EmployeeTransfer[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [toStoreId, setToStoreId] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "terminated">(
    "active",
  );
  const [mode, setMode] = useState<"transfer" | "status">("transfer");
  const [notes, setNotes] = useState("");
  const [missingShop, setMissingShop] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function reload(currentStoreId: string) {
    const [statusPeople, shopRows, rows] = await Promise.all([
      listStatusEmployees(currentStoreId),
      listTransferShops(),
      listTransfersForStore(currentStoreId),
    ]);
    setEmployees(statusPeople);
    setShops(shopRows);
    setHistory(rows);
    setEmployeeId((current) => {
      const candidates = statusPeople.filter(
        (person) =>
          person.employment_status === "active" ||
          person.employment_status === "inactive",
      );
      const next = candidates.some((person) => person.id === current)
        ? current
        : candidates[0]?.id || statusPeople[0]?.id || "";
      const person = statusPeople.find((row) => row.id === next);
      setStatus(
        person?.employment_status === "inactive"
          ? "inactive"
          : person?.employment_status === "terminated"
            ? "terminated"
            : "active",
      );
      return next;
    });
    const other = shopRows.find((shop) => shop.id !== currentStoreId);
    setToStoreId((current) => current || other?.id || "");
  }

  useEffect(() => {
    let active = true;
    getAssignedShopId()
      .then(async (assigned) => {
        if (!active) return;
        if (!assigned) {
          setMissingShop(true);
          return;
        }
        setStoreId(assigned);
        await reload(assigned);
      })
      .catch(() => {
        if (active) setError(t.transfers.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.transfers.loadError]);

  const destinations = useMemo(
    () => shops.filter((shop) => shop.id !== storeId),
    [shops, storeId],
  );

  function shopLabel(shop: TransferShop | null | undefined): string {
    if (!shop) return "—";
    const name = dir === "rtl" && shop.name_ar ? shop.name_ar : shop.name_en;
    return shop.store_code ? `${shop.store_code} · ${name}` : name;
  }

  function employeeLabel(employee: TransferEmployee): string {
    const name = dir === "rtl" && employee.name_ar ? employee.name_ar : employee.name_en;
    return employee.employee_code ? `${employee.employee_code} · ${name}` : name;
  }

  function changeMode(nextMode: "transfer" | "status") {
    setMode(nextMode);
    const candidates =
      nextMode === "transfer"
        ? employees.filter(
            (person) =>
              person.employment_status === "active" ||
              person.employment_status === "inactive",
          )
        : employees;
    const selected = candidates.find((person) => person.id === employeeId) ?? candidates[0];
    if (selected) {
      setEmployeeId(selected.id);
      setStatus(
        selected.employment_status === "inactive"
          ? "inactive"
          : selected.employment_status === "terminated"
            ? "terminated"
            : "active",
      );
    }
  }

  async function onSubmit() {
    if (!storeId || !employeeId) return;
    const selectedEmployee = employees.find((person) => person.id === employeeId);
    if (
      mode === "transfer" &&
      selectedEmployee?.employment_status !== "active" &&
      selectedEmployee?.employment_status !== "inactive"
    ) {
      setError(t.transfers.noTransferEligible);
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      if (mode === "transfer") {
        if (!toStoreId) {
          setError(t.transfers.shopRequired);
          setSaving(false);
          return;
        }
        await transferEmployee({
          employeeId,
          toStoreId,
          notes,
        });
      } else {
        await updateEmployeeStatus({
          employeeId,
          storeId,
          employmentStatus: status,
        });
      }
      setNotes("");
      setSaved(true);
      await reload(storeId);
      setSaving(false);
    } catch {
      setError(t.transfers.saveError);
      setSaving(false);
    }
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
          <h1 className="text-xl font-semibold text-slate-900">{t.store.tiles.transferStatus}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.transfers.subtitle}</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changeMode("transfer")}
            className={`min-h-11 flex-1 rounded-xl border px-3 text-sm font-semibold ${
              mode === "transfer"
                ? "border-[var(--erp-primary)] bg-[var(--erp-primary)] text-white"
                : "border-[var(--erp-border)] bg-white text-slate-700"
            }`}
          >
            {t.transfers.tabTransfer}
          </button>
          <button
            type="button"
            onClick={() => changeMode("status")}
            className={`min-h-11 flex-1 rounded-xl border px-3 text-sm font-semibold ${
              mode === "status"
                ? "border-[var(--erp-primary)] bg-[var(--erp-primary)] text-white"
                : "border-[var(--erp-border)] bg-white text-slate-700"
            }`}
          >
            {t.transfers.tabStatus}
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.transfers.noShop}</p>
        ) : employees.length === 0 ? (
          <p className="text-sm text-slate-600">{t.transfers.noEmployees}</p>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.transfers.employee}</span>
              {mode === "transfer" && !employees.some((person) =>
                person.employment_status === "active" || person.employment_status === "inactive",
              ) ? (
                <p className="text-sm text-slate-500">{t.transfers.noTransferEligible}</p>
              ) : <select
                value={employeeId}
                onChange={(event) => {
                  const next = event.target.value;
                  setEmployeeId(next);
                  const person = employees.find((row) => row.id === next);
                  setStatus(
                    person?.employment_status === "inactive"
                      ? "inactive"
                      : person?.employment_status === "terminated"
                        ? "terminated"
                        : "active",
                  );
                }}
                className={fieldClass}
              >
                {employees
                  .filter((employee) =>
                    mode === "status" ||
                    employee.employment_status === "active" ||
                    employee.employment_status === "inactive",
                  )
                  .map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employeeLabel(employee)}
                  </option>
                  ))}
              </select>}
            </label>

            {mode === "transfer" ? (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.transfers.toShop}</span>
                <select
                  value={toStoreId}
                  onChange={(event) => setToStoreId(event.target.value)}
                  className={fieldClass}
                >
                  {destinations.map((shop) => (
                    <option key={shop.id} value={shop.id}>
                      {shopLabel(shop)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.transfers.status}</span>
                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(
                      event.target.value as "active" | "inactive" | "terminated",
                    )
                  }
                  className={fieldClass}
                >
                  <option value="active">{t.transfers.statusActive}</option>
                  <option value="inactive">{t.transfers.statusInactive}</option>
                  <option value="terminated">{t.transfers.statusTerminated}</option>
                </select>
              </label>
            )}

            {mode === "transfer" ? (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.transfers.notes}</span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 py-2 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2"
                />
              </label>
            ) : null}

            {saved && <p className="text-sm text-emerald-700">{t.transfers.saved}</p>}
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={() => void onSubmit()}
              disabled={saving || (mode === "transfer" && destinations.length === 0)}
              className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? t.common.loading : t.transfers.save}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--erp-border)] bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">{t.transfers.history}</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">{t.transfers.emptyHistory}</p>
        ) : (
          <div className="grid gap-2">
            {history.map((row) => {
              const name =
                dir === "rtl" && row.employee?.name_ar
                  ? row.employee.name_ar
                  : row.employee?.name_en;
              return (
                <div
                  key={row.id}
                  className="rounded-xl border border-[var(--erp-border)] bg-slate-50 px-3 py-3 text-sm"
                >
                  <p className="font-semibold text-slate-900">{name ?? "—"}</p>
                  <p className="text-slate-600">
                    {shopLabel(row.from_store)} → {shopLabel(row.to_store)}
                  </p>
                  <p className="tabular-nums text-slate-500">
                    {row.transferred_at.slice(0, 16).replace("T", " ")}
                  </p>
                  {row.notes ? <p className="mt-1 text-slate-600">{row.notes}</p> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

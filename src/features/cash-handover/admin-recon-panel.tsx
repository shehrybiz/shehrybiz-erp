"use client";

import { useEffect, useState } from "react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import { currentHandoverDate, getCashRecon, listShops, setVerified } from "./api";
import { money } from "./calc";
import type { CashRecon, ShopRef } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function AdminReconPanel() {
  const { t, dir } = useLanguage();
  const [shops, setShops] = useState<ShopRef[]>([]);
  const [storeId, setStoreId] = useState("");
  const [date, setDate] = useState("");
  const [recon, setRecon] = useState<CashRecon | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listShops(), currentHandoverDate()])
      .then(([shopRows, today]) => {
        if (!active) return;
        setShops(shopRows);
        setDate(today);
        if (shopRows[0]) setStoreId(shopRows[0].id);
      })
      .catch(() => {
        if (active) setError(t.cashHandover.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.cashHandover.loadError]);

  useEffect(() => {
    if (!storeId || !date) return;
    let active = true;
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (cancelled) return;
      setError(null);
      getCashRecon(storeId, date)
        .then((summary) => {
          if (active) setRecon(summary);
        })
        .catch(() => {
          if (active) {
            setRecon(null);
            setError(t.cashHandover.loadError);
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      active = false;
      window.clearTimeout(id);
    };
  }, [date, storeId, t.cashHandover.loadError]);

  const displayRecon = storeId && date ? recon : null;

  async function onToggleVerified(id: string, next: boolean) {
    setVerifyError(null);
    const previous = recon;
    if (previous) {
      setRecon({
        ...previous,
        handovers: previous.handovers.map((row) =>
          row.id === id ? { ...row, verified_by_admin: next } : row,
        ),
      });
    }
    try {
      await setVerified(id, next);
    } catch {
      if (previous) setRecon(previous);
      setVerifyError(t.cashHandover.verifyError);
    }
  }

  function varianceLabel(value: number) {
    if (value > 0) return t.cashHandover.shortage;
    if (value < 0) return t.cashHandover.excess;
    return t.cashHandover.balanced;
  }

  function varianceClass(value: number) {
    if (value > 0) return "text-amber-700";
    if (value < 0) return "text-emerald-700";
    return "text-slate-900";
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--erp-border)] bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{t.cashHandover.reconTitle}</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.cashHandover.reconShop}</span>
          <select
            value={storeId}
            onChange={(event) => setStoreId(event.target.value)}
            className={fieldClass}
          >
            {shops.length === 0 && (
              <option value="">{t.cashHandover.reconAllShops}</option>
            )}
            {shops.map((shop) => {
              const label =
                dir === "rtl" && shop.name_ar
                  ? shop.name_ar
                  : shop.store_code
                    ? `${shop.store_code} · ${shop.name_en}`
                    : shop.name_en;
              return (
                <option key={shop.id} value={shop.id}>
                  {label}
                </option>
              );
            })}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.cashHandover.reconDate}</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={`${fieldClass} tabular-nums`}
          />
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : !displayRecon ? (
        <p className="text-sm text-slate-500">{t.cashHandover.reconAllShops}</p>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label={t.cashHandover.opening} value={displayRecon.openingBalance} />
            <Metric label={t.cashHandover.cashSales} value={displayRecon.cashSales} />
            <Metric label={t.cashHandover.cashExpenses} value={displayRecon.cashExpenses} />
            <Metric label={t.cashHandover.cashAdvances} value={displayRecon.cashAdvances} />
            <Metric label={t.cashHandover.cashBills} value={displayRecon.cashBills} />
            <Metric label={t.cashHandover.expected} value={displayRecon.expected} emphasize />
            <Metric label={t.cashHandover.handed} value={displayRecon.handedOver} emphasize />
            <div className="rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] px-3 py-3">
              <p className="text-xs text-slate-500">{t.cashHandover.variance}</p>
              <p className={`mt-1 text-base font-semibold tabular-nums ${varianceClass(displayRecon.variance)}`}>
                {money(Math.abs(displayRecon.variance))}
              </p>
              <p className={`text-xs font-medium ${varianceClass(displayRecon.variance)}`}>
                {varianceLabel(displayRecon.variance)}
              </p>
            </div>
          </div>

          {verifyError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {verifyError}
            </p>
          )}

          {displayRecon.handovers.length === 0 ? (
            <p className="text-sm text-slate-500">{t.cashHandover.emptyHandovers}</p>
          ) : (
            <div className="grid gap-3">
              {displayRecon.handovers.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {row.handover_type === "bank_deposit"
                          ? t.cashHandover.typeBank
                          : t.cashHandover.typeAdmin}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-900">
                        {money(row.amount)}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                          row.verified_by_admin
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {row.verified_by_admin
                          ? t.cashHandover.verified
                          : t.cashHandover.unverified}
                      </span>
                    </div>
                    {row.notes && <p className="text-xs text-slate-500">{row.notes}</p>}
                    {row.slip_key && (
                      <div className="max-w-xs overflow-hidden rounded-lg border border-[var(--erp-border)] bg-white">
                        <PrivateR2Image
                          objectKey={row.slip_key}
                          alt={t.cashHandover.slip}
                          className="h-24 w-full"
                          fallback={
                            <div className="flex h-24 items-center justify-center text-xs text-slate-500">
                              {t.cashHandover.slipPending}
                            </div>
                          }
                        />
                      </div>
                    )}
                  </div>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={row.verified_by_admin}
                      onChange={(event) => void onToggleVerified(row.id, event.target.checked)}
                      className="size-4 rounded border-slate-300 text-[var(--erp-primary)] focus:ring-[var(--erp-primary)]"
                    />
                    {t.cashHandover.verified}
                  </label>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Metric({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: number;
  emphasize?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] px-3 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-1 tabular-nums text-slate-900 ${
          emphasize ? "text-base font-semibold" : "text-sm font-medium"
        }`}
      >
        {money(value)}
      </p>
    </div>
  );
}

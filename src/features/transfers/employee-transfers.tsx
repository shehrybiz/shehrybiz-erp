"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { listTransfersForEmployee } from "./api";
import type { EmployeeTransfer, TransferShop } from "./types";

export function EmployeeTransfers({ employeeId }: { employeeId: string }) {
  const { t, dir } = useLanguage();
  const [rows, setRows] = useState<EmployeeTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listTransfersForEmployee(employeeId)
      .then((list) => {
        if (active) setRows(list);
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
  }, [employeeId, t.transfers.loadError]);

  function shopLabel(shop: TransferShop | null): string {
    if (!shop) return "—";
    const name = dir === "rtl" && shop.name_ar ? shop.name_ar : shop.name_en;
    return shop.store_code ? `${shop.store_code} · ${name}` : name;
  }

  return (
    <section className="space-y-3 rounded-xl border border-[var(--erp-border)] bg-white p-5">
      <h3 className="text-lg font-semibold text-slate-900">{t.transfers.history}</h3>
      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">{t.transfers.emptyEmployee}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-xl border border-[var(--erp-border)] px-3 py-2 text-sm text-slate-700"
            >
              <p>
                {shopLabel(row.from_store)} → {shopLabel(row.to_store)}
              </p>
              <p className="tabular-nums text-slate-500">
                {row.transferred_at.slice(0, 16).replace("T", " ")}
              </p>
              {row.notes ? <p className="mt-1">{row.notes}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

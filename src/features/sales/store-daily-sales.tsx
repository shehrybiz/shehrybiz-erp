"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import {
  currentSaleDate,
  getAssignedShop,
  getSale,
  listPaymentMethods,
  saveDay,
} from "./api";
import { SalesEntry, amountsFromSale, parseAmounts } from "./sales-entry";
import type { PaymentMethod, ShopRef } from "./types";

export function StoreDailySales() {
  const { t, dir } = useLanguage();
  const [shop, setShop] = useState<ShopRef | null>(null);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [saleDate, setSaleDate] = useState("");
  const [saleId, setSaleId] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [missingShop, setMissingShop] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getAssignedShop(), listPaymentMethods(), currentSaleDate()])
      .then(async ([assigned, paymentMethods, today]) => {
        if (!active) return;
        setShop(assigned);
        setMethods(paymentMethods);
        setSaleDate(today);
        if (!assigned) {
          setMissingShop(true);
          return;
        }
        const existing = await getSale(assigned.id, today);
        if (!active || !existing) return;
        setSaleId(existing.id);
        setLocked(existing.is_locked);
        setAmounts(amountsFromSale(paymentMethods, existing.lines));
        setNotice(existing.is_locked ? t.sales.lockedNote : t.sales.alreadyRecorded);
      })
      .catch(() => {
        if (active) setError(t.sales.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.sales.alreadyRecorded, t.sales.loadError, t.sales.lockedNote]);

  async function onSubmit() {
    if (!shop || locked) return;
    const parsed = parseAmounts(amounts, methods);
    if (!parsed) {
      setError(t.sales.amountRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await saveDay({
        storeId: shop.id,
        amounts: parsed,
        methods,
        lock: true,
        existingId: saleId ?? undefined,
      });
      setSaleId(result.sale.id);
      setLocked(result.sale.is_locked);
      setAmounts(amountsFromSale(methods, result.sale.lines));
      setNotice(result.alreadyRecorded ? t.sales.alreadyRecorded : t.sales.lockedNote);
      setSaving(false);
    } catch {
      setError(t.sales.saveError);
      setSaving(false);
    }
  }

  const shopName = shop ? (dir === "rtl" && shop.name_ar ? shop.name_ar : shop.name_en) : "";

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
          <h1 className="text-xl font-semibold text-slate-900">{t.store.tiles.dailySales}</h1>
          <p className="mt-1 text-sm tabular-nums text-slate-500">
            {t.sales.today}: {saleDate || "—"}
          </p>
          {shopName && <p className="text-sm font-medium text-[var(--erp-primary)]">{shopName}</p>}
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.sales.noShop}</p>
        ) : (
          <>
            {notice && <p className="text-sm text-slate-600">{notice}</p>}
            <SalesEntry
              methods={methods}
              amounts={amounts}
              readOnly={locked}
              onChange={(methodId, value) =>
                setAmounts((current) => ({ ...current, [methodId]: value }))
              }
            />
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            {!locked && (
              <button
                type="button"
                onClick={() => void onSubmit()}
                disabled={saving}
                className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? t.common.loading : t.sales.submit}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

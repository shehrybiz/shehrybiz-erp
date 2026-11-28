"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PhotoField } from "@/components/media/photo-field";
import { useLanguage } from "@/contexts/language-context";
import { uploadEntityImage } from "@/lib/r2/upload-client";
import {
  createHandover,
  currentHandoverDate,
  getAssignedShop,
  getCashRecon,
  updateHandoverSlip,
} from "./api";
import { money } from "./calc";
import type { CashHandover, CashRecon, HandoverType, ShopRef } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function StoreCashHandover() {
  const { t, dir } = useLanguage();
  const [shop, setShop] = useState<ShopRef | null>(null);
  const [date, setDate] = useState("");
  const [recon, setRecon] = useState<CashRecon | null>(null);
  const [handovers, setHandovers] = useState<CashHandover[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingShop, setMissingShop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [handoverType, setHandoverType] = useState<HandoverType>("bank_deposit");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [pendingSlipHandoverId, setPendingSlipHandoverId] = useState<string | null>(null);

  async function reload(assigned: ShopRef, handoverDate: string) {
    const summary = await getCashRecon(assigned.id, handoverDate);
    setRecon(summary);
    setHandovers(summary.handovers);
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAssignedShop(), currentHandoverDate()])
      .then(async ([assigned, today]) => {
        if (!active) return;
        setShop(assigned);
        setDate(today);
        if (!assigned) {
          setMissingShop(true);
          return;
        }
        await reload(assigned, today);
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

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!shop) return;

    if (pendingSlipHandoverId) {
      if (!slipFile) {
        setError(t.cashHandover.slipRequired);
        return;
      }
      setSaving(true);
      setError(null);
      try {
        const key = await uploadEntityImage({
          file: slipFile,
          prefix: "cash-handovers",
          entityId: pendingSlipHandoverId,
          filename: "slip.webp",
          preset: "document",
        });
        await updateHandoverSlip(pendingSlipHandoverId, key);
        setPendingSlipHandoverId(null);
        setSlipFile(null);
        setSuccess(t.cashHandover.success);
        await reload(shop, date);
      } catch {
        setError(t.cashHandover.slipError);
      } finally {
        setSaving(false);
      }
      return;
    }

    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(t.cashHandover.amountRequired);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const saved = await createHandover({
        storeId: shop.id,
        handoverType,
        amount: Math.round(parsed * 100) / 100,
        notes,
      });
      if (slipFile) {
        setPendingSlipHandoverId(saved.id);
        try {
          const key = await uploadEntityImage({
            file: slipFile,
            prefix: "cash-handovers",
            entityId: saved.id,
            filename: "slip.webp",
            preset: "document",
          });
          await updateHandoverSlip(saved.id, key);
        } catch {
          setError(t.cashHandover.slipError);
          await reload(shop, date);
          setSaving(false);
          return;
        }
        setPendingSlipHandoverId(null);
      }
      setAmount("");
      setNotes("");
      setSlipFile(null);
      setHandoverType("bank_deposit");
      setSuccess(t.cashHandover.success);
      await reload(shop, date);
      setSaving(false);
    } catch {
      setError(t.cashHandover.saveError);
      setSaving(false);
    }
  }

  const shopName = shop ? (dir === "rtl" && shop.name_ar ? shop.name_ar : shop.name_en) : "";
  const remaining = recon ? recon.variance : 0;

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
          <h1 className="text-xl font-semibold text-slate-900">{t.cashHandover.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.cashHandover.subtitle}</p>
          <p className="mt-1 text-sm tabular-nums text-slate-500">
            {t.cashHandover.today}: {date || "—"}
          </p>
          {shopName && <p className="text-sm font-medium text-[var(--erp-primary)]">{shopName}</p>}
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.cashHandover.noShop}</p>
        ) : (
          <>
            {recon && (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] p-3">
                <div>
                  <p className="text-xs text-slate-500">{t.cashHandover.expected}</p>
                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {money(recon.expected)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.cashHandover.handed}</p>
                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {money(recon.handedOver)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.cashHandover.remaining}</p>
                  <p
                    className={`text-sm font-semibold tabular-nums ${
                      remaining > 0
                        ? "text-amber-700"
                        : remaining < 0
                          ? "text-emerald-700"
                          : "text-slate-900"
                    }`}
                  >
                    {money(remaining)}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.cashHandover.type}</span>
                <select
                  value={handoverType}
                  disabled={saving || Boolean(pendingSlipHandoverId)}
                  onChange={(event) => setHandoverType(event.target.value as HandoverType)}
                  className={fieldClass}
                >
                  <option value="bank_deposit">{t.cashHandover.typeBank}</option>
                  <option value="admin_handover">{t.cashHandover.typeAdmin}</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.cashHandover.amount}</span>
                <input
                  required
                  inputMode="decimal"
                  value={amount}
                  disabled={saving || Boolean(pendingSlipHandoverId)}
                  onChange={(event) => setAmount(event.target.value)}
                  className={`${fieldClass} tabular-nums`}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.cashHandover.notes}</span>
                <textarea
                  value={notes}
                  disabled={saving || Boolean(pendingSlipHandoverId)}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 py-2 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2"
                />
              </label>

              <PhotoField
                objectKey={null}
                pendingFile={slipFile}
                onPick={setSlipFile}
                preset="document"
                label={pendingSlipHandoverId ? t.cashHandover.pendingSlip : t.cashHandover.slip}
                pendingLabel={t.cashHandover.slipPending}
                uploadLabel={t.cashHandover.slipUpload}
                changeLabel={t.cashHandover.slipChange}
              />

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              )}
              {success && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  {success}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving
                  ? t.common.loading
                  : pendingSlipHandoverId
                    ? t.cashHandover.retrySlip
                    : t.cashHandover.submit}
              </button>
            </form>

            <div className="space-y-2 border-t border-[var(--erp-border)] pt-4">
              {handovers.length === 0 ? (
                <p className="text-sm text-slate-500">{t.cashHandover.emptyToday}</p>
              ) : (
                handovers.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] px-3 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800">
                        {row.handover_type === "bank_deposit"
                          ? t.cashHandover.typeBank
                          : t.cashHandover.typeAdmin}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-900">
                        {money(row.amount)}
                      </span>
                    </div>
                    {row.notes && <p className="mt-1 text-xs text-slate-500">{row.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

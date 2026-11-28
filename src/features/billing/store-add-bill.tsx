"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { formatRiyadhDate } from "@/lib/riyadh-date";
import {
  createBill,
  findDuplicateBillNumber,
  getAssignedShop,
  quickAddTaxCompany,
  searchTaxCompanies,
} from "./api";
import { billAmountsMatch, defaultStatusForMethod, money, recomputeFromExcl, round2 } from "./calc";
import { decodeQrFromImageFile, decodeQrFromVideo } from "./qr-scan";
import type { BillPaymentMethod, ShopRef, TaxCompanyHit } from "./types";
import { amountExclFromTotal, decodeZatcaQr } from "./zatca";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function StoreAddBill() {
  const { t, dir } = useLanguage();
  const [shop, setShop] = useState<ShopRef | null>(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [missingShop, setMissingShop] = useState(false);

  const [companyQuery, setCompanyQuery] = useState("");
  const [hits, setHits] = useState<TaxCompanyHit[]>([]);
  const [company, setCompany] = useState<TaxCompanyHit | null>(null);
  const [searching, setSearching] = useState(false);

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickNameEn, setQuickNameEn] = useState("");
  const [quickNameAr, setQuickNameAr] = useState("");
  const [quickTaxId, setQuickTaxId] = useState("");

  const [billNumber, setBillNumber] = useState("");
  const [billDate, setBillDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<BillPaymentMethod>("Cash");
  const [excl, setExcl] = useState("");
  const [tax, setTax] = useState("");
  const [total, setTotal] = useState("");
  const [zatcaRaw, setZatcaRaw] = useState<string | null>(null);
  const [duplicateWarn, setDuplicateWarn] = useState(false);
  const [duplicateLookupFailed, setDuplicateLookupFailed] = useState(false);

  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimer = useRef<number | null>(null);
  const cameraRequest = useRef(0);
  const mounted = useRef(true);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    const dateId = window.setTimeout(() => {
      if (active) setBillDate(formatRiyadhDate());
    }, 0);
    getAssignedShop()
      .then((assigned) => {
        if (!active) return;
        setShop(assigned);
        if (!assigned) setMissingShop(true);
      })
      .catch(() => {
        if (active) setError(t.billing.loadError);
      })
      .finally(() => {
        if (active) setLoadingShop(false);
      });
    return () => {
      active = false;
      mounted.current = false;
      window.clearTimeout(dateId);
      stopCamera();
    };
  }, [t.billing.loadError]);

  const companyNeedle = companyQuery.trim();
  const showHits = companyNeedle.length >= 1 ? hits : [];
  const showDuplicateWarn =
    Boolean(company?.id && billNumber.trim()) && duplicateWarn;

  useEffect(() => {
    const needle = companyQuery.trim();
    if (needle.length < 1) return;
    let active = true;
    const handle = window.setTimeout(() => {
      setSearching(true);
      searchTaxCompanies(needle)
        .then((rows) => {
          if (active) setHits(rows);
        })
        .catch(() => {
          if (active) setHits([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [companyQuery]);

  useEffect(() => {
    if (!company?.id || !billNumber.trim()) return;
    let active = true;
    findDuplicateBillNumber(company.id, billNumber)
      .then((dup) => {
        if (active) {
          setDuplicateWarn(dup);
          setDuplicateLookupFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setDuplicateWarn(false);
          setDuplicateLookupFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [company?.id, billNumber]);

  function stopCamera() {
    cameraRequest.current += 1;
    if (scanTimer.current) {
      window.clearInterval(scanTimer.current);
      scanTimer.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (mounted.current) setScanning(false);
  }

  async function startCamera() {
    setError(null);
    const requestId = ++cameraRequest.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (!mounted.current || requestId !== cameraRequest.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (!mounted.current || requestId !== cameraRequest.current) return;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        void video.play().catch(() => {
          if (mounted.current && requestId === cameraRequest.current) {
            setError(t.billing.cameraError);
            stopCamera();
          }
        });
      });
      scanTimer.current = window.setInterval(() => {
        const video = videoRef.current;
        if (!video) return;
        void decodeQrFromVideo(video).then((raw) => {
          if (!mounted.current || requestId !== cameraRequest.current) return;
          if (!raw) return;
          applyZatca(raw);
          stopCamera();
        }).catch(() => {
          if (mounted.current && requestId === cameraRequest.current) {
            setError(t.billing.cameraError);
            stopCamera();
          }
        });
      }, 500);
    } catch {
      if (mounted.current && requestId === cameraRequest.current) {
        setError(t.billing.cameraError);
        stopCamera();
      }
    }
  }

  function applyZatca(raw: string) {
    const decoded = decodeZatcaQr(raw);
    if (!decoded) {
      setError(t.billing.zatcaInvalid);
      return;
    }
    setZatcaRaw(decoded.raw);
    setError(null);
    if (decoded.invoiceDate) setBillDate(decoded.invoiceDate);
    if (decoded.totalAmount != null && decoded.taxAmount != null) {
      const exclValue = amountExclFromTotal(decoded.totalAmount, decoded.taxAmount);
      setTotal(String(decoded.totalAmount));
      setTax(String(decoded.taxAmount));
      setExcl(String(exclValue));
    } else if (decoded.totalAmount != null) {
      const exclValue = round2(decoded.totalAmount / 1.15);
      const math = recomputeFromExcl(exclValue);
      setExcl(String(exclValue));
      setTax(String(math.tax));
      setTotal(String(math.total));
    }
    if (decoded.vatNumber) {
      setQuickTaxId(decoded.vatNumber);
      setCompanyQuery(decoded.sellerName || decoded.vatNumber);
    } else if (decoded.sellerName) {
      setCompanyQuery(decoded.sellerName);
      setQuickNameEn(decoded.sellerName);
    }
    if (decoded.sellerName) setQuickNameEn(decoded.sellerName);
  }

  async function onPickQrFile(file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const raw = await decodeQrFromImageFile(file);
      if (!raw) {
        setError(t.billing.zatcaInvalid);
        return;
      }
      applyZatca(raw);
    } catch {
      setError(t.billing.zatcaInvalid);
    }
  }

  function onExclChange(value: string) {
    setExcl(value);
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    const math = recomputeFromExcl(parsed);
    setTax(String(math.tax));
    setTotal(String(math.total));
  }

  async function onQuickAdd() {
    if (!quickNameEn.trim()) {
      setError(t.billing.nameRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const created = await quickAddTaxCompany({
        nameEn: quickNameEn,
        nameAr: quickNameAr,
        taxId: quickTaxId,
      });
      setCompany(created);
      setCompanyQuery(created.name_en);
      setHits([]);
      setQuickOpen(false);
      setSaving(false);
    } catch {
      setError(t.billing.quickAddError);
      setSaving(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!shop) return;
    if (!company) {
      setError(t.billing.companyRequired);
      return;
    }
    const exclN = Number(excl);
    const taxN = Number(tax);
    const totalN = Number(total);
    if (!Number.isFinite(exclN) || !Number.isFinite(taxN) || taxN < 0) {
      setError(t.billing.amountRequired);
      return;
    }
    if (!billAmountsMatch(exclN, taxN, totalN)) {
      setError(t.billing.amountMismatch);
      return;
    }

    if (duplicateLookupFailed && company && billNumber.trim()) {
      try {
        const duplicate = await findDuplicateBillNumber(company.id, billNumber);
        setDuplicateWarn(duplicate);
        setDuplicateLookupFailed(false);
      } catch {
        setError(t.billing.duplicateCheckFailed);
        return;
      }
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (billNumber.trim()) {
        try {
          const duplicate = await findDuplicateBillNumber(company.id, billNumber);
          setDuplicateWarn(duplicate);
          setDuplicateLookupFailed(false);
        } catch {
          setDuplicateLookupFailed(true);
          setError(t.billing.duplicateCheckFailed);
          return;
        }
      }

      const saved = await createBill({
        storeId: shop.id,
        companyId: company.id,
        billNumber,
        billDate,
        paymentMethod,
        paymentStatus: defaultStatusForMethod(paymentMethod),
        paidAmount: paymentMethod === "Credit" ? 0 : totalN,
        amountExclTax: exclN,
        taxAmount: Number.isFinite(taxN) ? taxN : 0,
        totalAmount: totalN,
        zatcaQrRaw: zatcaRaw,
      });
      setSuccess(
        t.billing.submitSuccess.replace("{code}", saved.bill_code ?? saved.id.slice(0, 8)),
      );
      setBillNumber("");
      setExcl("");
      setTax("");
      setTotal("");
      setZatcaRaw(null);
      setCompany(null);
      setCompanyQuery("");
      setDuplicateWarn(false);
      setDuplicateLookupFailed(false);
      setPaymentMethod("Cash");
    } catch {
      setError(t.billing.saveError);
    } finally {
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
          <h1 className="text-xl font-semibold text-slate-900">{t.billing.addBillTitle}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.billing.addBillSubtitle}</p>
          {shopName && <p className="text-sm font-medium text-[var(--erp-primary)]">{shopName}</p>}
        </div>

        {loadingShop ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.billing.noShop}</p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="space-y-2 rounded-xl border border-[var(--erp-border)] bg-[var(--erp-canvas)] p-3">
              <p className="text-sm font-semibold text-slate-800">{t.billing.zatcaTitle}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void (scanning ? stopCamera() : startCamera())}
                  className="min-h-11 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700"
                >
                  {scanning ? t.billing.stopCamera : t.billing.scanQr}
                </button>
                <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700">
                  {t.billing.uploadQr}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(event) => void onPickQrFile(event.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
              {scanning && (
                <video ref={videoRef} muted playsInline className="mt-2 max-h-56 w-full rounded-xl bg-black object-cover" />
              )}
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">{t.billing.pasteQr}</span>
                <textarea
                  rows={2}
                  placeholder={t.billing.pasteQrHint}
                  className="w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 py-2 text-sm outline-none ring-[var(--erp-primary)] focus:ring-2"
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (value) applyZatca(value);
                  }}
                />
              </label>
              {zatcaRaw && (
                <p className="text-xs text-emerald-700">{t.billing.zatcaApplied}</p>
              )}
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.companySearch}</span>
              <input
                value={companyQuery}
                onChange={(event) => {
                  const next = event.target.value;
                  setCompanyQuery(next);
                  setCompany(null);
                  setDuplicateWarn(false);
                  setDuplicateLookupFailed(false);
                  if (!next.trim()) setHits([]);
                }}
                placeholder={t.billing.companySearchHint}
                className={fieldClass}
              />
            </label>
            {company && (
              <p className="text-sm text-[var(--erp-primary)]">
                {company.company_code} · {dir === "rtl" && company.name_ar ? company.name_ar : company.name_en}
              </p>
            )}
            {searching && <p className="text-xs text-slate-500">{t.common.loading}</p>}
            {!company && showHits.length > 0 && (
              <ul className="overflow-hidden rounded-xl border border-[var(--erp-border)]">
                {showHits.map((hit) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCompany(hit);
                        setCompanyQuery(hit.name_en);
                        setHits([]);
                      }}
                      className="flex min-h-11 w-full items-center justify-between gap-2 border-b border-[var(--erp-border)] bg-white px-3 text-start text-sm last:border-b-0"
                    >
                      <span>
                        {dir === "rtl" && hit.name_ar ? hit.name_ar : hit.name_en}
                      </span>
                      <span className="tabular-nums text-slate-500">{hit.company_code}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setQuickOpen((open) => !open)}
              className="min-h-11 text-sm font-medium text-[var(--erp-primary)]"
            >
              {t.billing.quickAdd}
            </button>
            {quickOpen && (
              <div className="space-y-2 rounded-xl border border-[var(--erp-border)] p-3">
                <input
                  value={quickNameEn}
                  onChange={(event) => setQuickNameEn(event.target.value)}
                  placeholder={t.billing.nameEn}
                  className={fieldClass}
                />
                <input
                  value={quickNameAr}
                  onChange={(event) => setQuickNameAr(event.target.value)}
                  placeholder={t.billing.nameAr}
                  className={fieldClass}
                />
                <input
                  value={quickTaxId}
                  onChange={(event) => setQuickTaxId(event.target.value)}
                  placeholder={t.billing.taxId}
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={() => void onQuickAdd()}
                  disabled={saving}
                  className="min-h-11 w-full rounded-xl bg-[var(--erp-primary)] text-sm font-semibold text-white disabled:opacity-60"
                >
                  {t.billing.quickAddSave}
                </button>
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.billNumber}</span>
              <input
                value={billNumber}
                onChange={(event) => {
                  setBillNumber(event.target.value);
                  setDuplicateWarn(false);
                  setDuplicateLookupFailed(false);
                }}
                className={fieldClass}
              />
            </label>
            {showDuplicateWarn && (
              <p className="text-sm text-amber-700">{t.billing.duplicateBill}</p>
            )}
            {duplicateLookupFailed && (
              <p role="alert" className="text-sm text-red-700">{t.billing.duplicateCheckFailed}</p>
            )}

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.billDate}</span>
              <input
                type="date"
                required
                value={billDate}
                onChange={(event) => setBillDate(event.target.value)}
                className={`${fieldClass} tabular-nums`}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.paymentMethod}</span>
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value as BillPaymentMethod)}
                className={fieldClass}
              >
                <option value="Card">{t.billing.methodCard}</option>
                <option value="Cash">{t.billing.methodCash}</option>
                <option value="Transfer">{t.billing.methodTransfer}</option>
                <option value="Credit">{t.billing.methodCredit}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.amountExcl}</span>
              <input
                required
                inputMode="decimal"
                value={excl}
                onChange={(event) => onExclChange(event.target.value)}
                className={`${fieldClass} tabular-nums`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.taxAmount}</span>
              <input
                inputMode="decimal"
                value={tax}
                onChange={(event) => {
                  setTax(event.target.value);
                  const exclN = Number(excl);
                  const taxN = Number(event.target.value);
                  if (Number.isFinite(exclN) && Number.isFinite(taxN)) {
                    setTotal(String(round2(exclN + taxN)));
                  }
                }}
                className={`${fieldClass} tabular-nums`}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.billing.total}</span>
              <input
                inputMode="decimal"
                value={total}
                onChange={(event) => setTotal(event.target.value)}
                className={`${fieldClass} tabular-nums`}
              />
            </label>
            {(excl || tax || total) && (
              <p className="text-xs tabular-nums text-slate-500">
                {t.billing.amountExcl} {money(Number(excl) || 0)} · {t.billing.taxAmount}{" "}
                {money(Number(tax) || 0)} · {t.billing.total} {money(Number(total) || 0)}
              </p>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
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
              {saving ? t.common.loading : t.billing.submitBill}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

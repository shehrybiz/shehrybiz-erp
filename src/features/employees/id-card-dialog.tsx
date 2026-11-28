"use client";

import { useEffect, useState } from "react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import {
  downloadIdCardPdf,
  qrDataUrlForText,
  urlToDataUrl,
} from "@/features/printing/id-card-pdf";
import {
  defaultIdCardLayout,
  getIdCardTemplate,
} from "@/features/settings-system/id-card-templates-api";
import type { IdCardLayout } from "@/features/settings-system/types";
import { fetchViewUrl } from "@/lib/r2/upload-client";
import type { Employee } from "./types";

const DEFAULT_FRONT = "/brand/id-card-front-template.png";

async function objectKeyToDataUrl(objectKey: string | null): Promise<string | null> {
  if (!objectKey) return null;
  try {
    const viewUrl = await fetchViewUrl(objectKey);
    return urlToDataUrl(viewUrl);
  } catch {
    return null;
  }
}

export function IdCardDialog({
  employee,
  onClose,
}: {
  employee: Employee;
  onClose: () => void;
}) {
  const { t, dir } = useLanguage();
  const [companyOverlay, setCompanyOverlay] = useState("");
  const [layout, setLayout] = useState<IdCardLayout>(defaultIdCardLayout());
  const [frontKey, setFrontKey] = useState<string | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name =
    dir === "rtl" && employee.name_ar ? employee.name_ar : employee.name_en;
  const shopName =
    dir === "rtl" && employee.store?.name_ar ? employee.store.name_ar : employee.store?.name_en;
  const shop = employee.store?.store_code
    ? `${employee.store.store_code}${shopName ? ` · ${shopName}` : ""}`
    : shopName ?? "";

  useEffect(() => {
    let active = true;
    void getIdCardTemplate()
      .then((template) => {
        if (!active) return;
        // Logo is baked into the artwork; only overlay text when override is set.
        setCompanyOverlay(template?.layout.company_override?.trim() ?? "");
        setLayout(template?.layout ?? defaultIdCardLayout());
        setFrontKey(template?.front_background_key ?? null);
      })
      .catch(() => {
        /* keep defaults */
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void qrDataUrlForText(employee.employee_code || employee.id).then((url) => {
      if (active) setQrPreview(url);
    });
    return () => {
      active = false;
    };
  }, [employee.employee_code, employee.id]);

  async function download() {
    setSaving(true);
    setError(null);
    try {
      const [photo, backgroundFromR2, qr] = await Promise.all([
        objectKeyToDataUrl(employee.photo_key),
        objectKeyToDataUrl(frontKey),
        qrDataUrlForText(employee.employee_code || employee.id),
      ]);
      const background = backgroundFromR2 || (await urlToDataUrl(DEFAULT_FRONT));
      await downloadIdCardPdf({
        name: employee.name_en,
        code: employee.employee_code ?? "—",
        job: employee.job_position ?? "",
        shop: employee.store?.store_code
          ? `${employee.store.store_code}${employee.store.name_en ? ` · ${employee.store.name_en}` : ""}`
          : employee.store?.name_en ?? "",
        phone: employee.phone ?? "",
        company: companyOverlay,
        photoDataUrl: photo,
        backgroundDataUrl: background,
        qrDataUrl: qr,
        filename: `id-card-${employee.employee_code ?? employee.id}`,
        layout,
      });
      setSaving(false);
    } catch {
      setError(t.employees.idCardError);
      setSaving(false);
    }
  }

  const previewBg = !frontKey
    ? { backgroundImage: `url(${DEFAULT_FRONT})`, backgroundSize: "cover" as const }
    : undefined;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-labelledby="id-card-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[var(--erp-border)] bg-white p-5 shadow-xl"
      >
        <h2 id="id-card-title" className="text-lg font-semibold text-slate-900">
          {t.employees.idCard}
        </h2>

        <div
          className="relative mx-auto mt-4 w-full max-w-[216px] overflow-hidden rounded-xl border border-[var(--erp-border)] shadow-sm"
          style={{ aspectRatio: "54 / 85.6", ...previewBg }}
        >
          {frontKey ? (
            <PrivateR2Image
              objectKey={frontKey}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              fallback={<div className="absolute inset-0 bg-white" />}
            />
          ) : null}

          <div className="absolute left-1/2 top-[21%] h-[28%] w-[52%] -translate-x-1/2 overflow-hidden rounded-full border-2 border-[#D4AF37] bg-[#5C0A1A]">
            <PrivateR2Image
              objectKey={employee.photo_key}
              alt={name}
              className="h-full w-full object-cover"
              fallback={
                <div className="flex h-full items-center justify-center px-2 text-center text-[9px] text-white/70">
                  {t.employees.photoPending}
                </div>
              }
            />
          </div>

          <div className="absolute inset-x-3 top-[58%] text-center">
            {companyOverlay ? (
              <p className="truncate text-[10px] font-semibold text-[#8B1A1A]">{companyOverlay}</p>
            ) : null}
            <p className="truncate text-sm font-bold leading-tight text-slate-900">{name}</p>
            <p className="font-mono text-xs tabular-nums text-slate-700">
              {employee.employee_code ?? "—"}
            </p>
            {layout.show_job && employee.job_position ? (
              <p className="truncate text-[10px] text-slate-600">{employee.job_position}</p>
            ) : null}
            {layout.show_shop && shop ? (
              <p className="truncate text-[10px] text-slate-600">{shop}</p>
            ) : null}
            {layout.show_phone && employee.phone ? (
              <p className="truncate text-[10px] tabular-nums text-slate-600">{employee.phone}</p>
            ) : null}
          </div>

          {qrPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrPreview}
              alt=""
              className="absolute bottom-[6%] right-[7%] h-[16%] w-[16%] bg-white object-contain p-0.5"
            />
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700"
          >
            {t.employees.cancel}
          </button>
          <button
            type="button"
            onClick={() => void download()}
            disabled={saving}
            className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? t.common.loading : t.employees.idCardDownload}
          </button>
        </div>
      </div>
    </div>
  );
}

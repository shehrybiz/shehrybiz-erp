"use client";

import { FormEvent, useEffect, useState } from "react";
import { PhotoField } from "@/components/media/photo-field";
import { useLanguage } from "@/contexts/language-context";
import { deleteR2Object, uploadEntityImage } from "@/lib/r2/upload-client";
import { getInstitutionSettings, saveInstitutionSettings } from "./api";
import type { InstitutionSettings } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function InstitutionPanel() {
  const { t } = useLanguage();
  const [row, setRow] = useState<InstitutionSettings | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [cr, setCr] = useState("");
  const [taxId, setTaxId] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [topMm, setTopMm] = useState("0");
  const [bottomMm, setBottomMm] = useState("0");
  const [opacity, setOpacity] = useState("0.08");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    getInstitutionSettings()
      .then((data) => {
        if (!active) return;
        setRow(data);
        setNameEn(data?.company_name_en ?? "");
        setNameAr(data?.company_name_ar ?? "");
        setCr(data?.cr_number ?? "");
        setTaxId(data?.tax_id ?? "");
        setAddress(data?.address ?? "");
        setPhone(data?.phone ?? "");
        setEmail(data?.email ?? "");
        setWhatsapp(data?.admin_whatsapp ?? "");
        setTopMm(String(data?.letterhead_top_mm ?? 0));
        setBottomMm(String(data?.letterhead_bottom_mm ?? 0));
        setOpacity(String(data?.watermark_opacity ?? 0.08));
      })
      .catch(() => {
        if (active) setError(t.settings.institutionLoadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.settings.institutionLoadError]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const top = Number(topMm);
    const bottom = Number(bottomMm);
    const watermark = Number(opacity);
    if (![top, bottom, watermark].every((value) => Number.isFinite(value)) || watermark < 0 || watermark > 1) {
      setError(t.settings.marginsInvalid);
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      let logoKey = row?.logo_key ?? null;
      let savedRow = await saveInstitutionSettings(
        {
          company_name_en: nameEn,
          company_name_ar: nameAr,
          cr_number: cr,
          tax_id: taxId,
          address,
          phone,
          email,
          admin_whatsapp: whatsapp,
          letterhead_top_mm: top,
          letterhead_bottom_mm: bottom,
          watermark_opacity: watermark,
        },
        row?.id,
      );

      if (logoFile) {
        logoKey = await uploadEntityImage({
          file: logoFile,
          prefix: "templates",
          entityId: savedRow.id,
          filename: `logo-${Date.now()}.webp`,
          preset: "document",
        });
        const previousLogoKey = savedRow.logo_key;
        savedRow = await saveInstitutionSettings(
          {
            company_name_en: nameEn,
            company_name_ar: nameAr,
            cr_number: cr,
            tax_id: taxId,
            address,
            phone,
            email,
            admin_whatsapp: whatsapp,
            letterhead_top_mm: top,
            letterhead_bottom_mm: bottom,
            watermark_opacity: watermark,
            logo_key: logoKey,
          },
          savedRow.id,
        );
        if (previousLogoKey && previousLogoKey !== logoKey) {
          await deleteR2Object(previousLogoKey);
        }
      }

      setRow(savedRow);
      setLogoFile(null);
      setSaved(true);
      setSaving(false);
    } catch {
      setError(t.settings.institutionSaveError);
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">{t.common.loading}</p>;

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-4 rounded-xl border border-[var(--erp-border)] bg-white p-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t.settings.tabInstitution}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.settings.institutionSubtitle}</p>
      </div>

      <PhotoField
        objectKey={row?.logo_key}
        pendingFile={logoFile}
        onPick={setLogoFile}
        preset="document"
        label={t.settings.logo}
        pendingLabel={t.settings.logoPending}
        uploadLabel={t.settings.logoUpload}
        changeLabel={t.settings.logoChange}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.companyNameEn}</span>
          <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.companyNameAr}</span>
          <input value={nameAr} onChange={(e) => setNameAr(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.crNumber}</span>
          <input value={cr} onChange={(e) => setCr(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.taxId}</span>
          <input value={taxId} onChange={(e) => setTaxId(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">{t.settings.address}</span>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.phone}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.email}</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">{t.settings.adminWhatsapp}</span>
          <input
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="9665XXXXXXXX"
            className={`${fieldClass} tabular-nums`}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.letterheadTop}</span>
          <input
            inputMode="decimal"
            value={topMm}
            onChange={(e) => setTopMm(e.target.value)}
            className={`${fieldClass} tabular-nums`}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.settings.letterheadBottom}</span>
          <input
            inputMode="decimal"
            value={bottomMm}
            onChange={(e) => setBottomMm(e.target.value)}
            className={`${fieldClass} tabular-nums`}
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">{t.settings.watermarkOpacity}</span>
          <input
            inputMode="decimal"
            value={opacity}
            onChange={(e) => setOpacity(e.target.value)}
            className={`${fieldClass} tabular-nums`}
          />
        </label>
      </div>

      {saved && <p className="text-sm text-emerald-700">{t.settings.institutionSaved}</p>}
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? t.common.loading : t.settings.save}
      </button>
    </form>
  );
}

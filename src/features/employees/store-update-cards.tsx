"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PhotoField } from "@/components/media/photo-field";
import { useLanguage } from "@/contexts/language-context";
import { formatDualDate } from "@/lib/dates/hijri";
import { uploadEntityImage } from "@/lib/r2/upload-client";
import {
  getEmployeeCardState,
  getMyAssignedStore,
  listStoreEmployees,
  updateEmployeeCards,
} from "./api";
import type { StoreEmployeeRef } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base tabular-nums text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

type CardForm = {
  saudi_id_expiry: string;
  baladiya_expiry: string;
  saudi_id_key: string | null;
  baladiya_key: string | null;
};

function hijriHint(isoDate: string, locale: "en" | "ar"): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  try {
    return formatDualDate(`${isoDate}T12:00:00`, locale);
  } catch {
    return null;
  }
}

export function StoreUpdateCards() {
  const { t, dir, lang } = useLanguage();
  const locale = lang === "ar" ? "ar" : "en";
  const [employees, setEmployees] = useState<StoreEmployeeRef[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [cards, setCards] = useState<CardForm>({
    saudi_id_expiry: "",
    baladiya_expiry: "",
    saudi_id_key: null,
    baladiya_key: null,
  });
  const [iqamaFile, setIqamaFile] = useState<File | null>(null);
  const [baladiyaFile, setBaladiyaFile] = useState<File | null>(null);
  const [missingShop, setMissingShop] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [cleanupWarning, setCleanupWarning] = useState(false);

  const loadCards = useCallback(
    async (id: string, stillActive: () => boolean = () => true) => {
      const state = await getEmployeeCardState(id);
      if (!stillActive()) return;
      if (!state) {
        setError(t.cards.loadError);
        return;
      }
      setCards({
        saudi_id_expiry: state.saudi_id_expiry ?? "",
        baladiya_expiry: state.baladiya_expiry ?? "",
        saudi_id_key: state.saudi_id_key,
        baladiya_key: state.baladiya_key,
      });
      setCleanupWarning(false);
      setIqamaFile(null);
      setBaladiyaFile(null);
      setSaved(false);
    },
    [t.cards.loadError],
  );

  useEffect(() => {
    let active = true;
    getMyAssignedStore()
      .then(async (shop) => {
        if (!active) return;
        if (!shop) {
          setMissingShop(true);
          return;
        }
        const people = await listStoreEmployees(shop.id);
        if (!active) return;
        setEmployees(people);
        if (people[0]) {
          setEmployeeId(people[0].id);
          await loadCards(people[0].id, () => active);
        }
      })
      .catch(() => {
        if (active) setError(t.cards.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadCards, t.cards.loadError]);

  async function onPick(id: string) {
    setEmployeeId(id);
    setError(null);
    setCleanupWarning(false);
    try {
      await loadCards(id);
    } catch {
      setError(t.cards.loadError);
    }
  }

  async function onSave() {
    if (!employeeId) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      let saudiKey = cards.saudi_id_key;
      let baladiyaKey = cards.baladiya_key;

      if (iqamaFile) {
        try {
          saudiKey = await uploadEntityImage({
            file: iqamaFile,
            prefix: "employees",
            entityId: employeeId,
            filename: `saudi-id-${Date.now()}.webp`,
            preset: "document",
          });
        } catch {
          setError(t.cards.photoError);
          setSaving(false);
          return;
        }
      }
      if (baladiyaFile) {
        try {
          baladiyaKey = await uploadEntityImage({
            file: baladiyaFile,
            prefix: "employees",
            entityId: employeeId,
            filename: `baladiya-${Date.now()}.webp`,
            preset: "document",
          });
        } catch {
          setError(t.cards.photoError);
          setSaving(false);
          return;
        }
      }

      const savedCards = await updateEmployeeCards(employeeId, {
        saudi_id_expiry: cards.saudi_id_expiry,
        baladiya_expiry: cards.baladiya_expiry,
        saudi_id_key: saudiKey,
        baladiya_key: baladiyaKey,
      });
      setCleanupWarning(Boolean(savedCards.cleanup_pending));
      setCards({
        saudi_id_expiry: savedCards.saudi_id_expiry ?? "",
        baladiya_expiry: savedCards.baladiya_expiry ?? "",
        saudi_id_key: savedCards.saudi_id_key,
        baladiya_key: savedCards.baladiya_key,
      });
      setIqamaFile(null);
      setBaladiyaFile(null);
      setSaved(true);
      setSaving(false);
    } catch {
      setError(t.cards.saveError);
      setSaving(false);
    }
  }

  function label(person: StoreEmployeeRef): string {
    const name = dir === "rtl" && person.name_ar ? person.name_ar : person.name_en;
    return person.employee_code ? `${person.employee_code} · ${name}` : name;
  }

  const iqamaHijri = hijriHint(cards.saudi_id_expiry, locale);
  const baladiyaHijri = hijriHint(cards.baladiya_expiry, locale);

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
        <h1 className="text-xl font-semibold text-slate-900">{t.store.tiles.updateCards}</h1>
        {cleanupWarning && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t.cards.cleanupPending}
          </p>
        )}
        {loading ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : missingShop ? (
          <p className="text-sm text-slate-600">{t.cards.noShop}</p>
        ) : employees.length === 0 ? (
          <p className="text-sm text-slate-600">{t.cards.noEmployees}</p>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.cards.employee}</span>
              <select
                value={employeeId}
                onChange={(event) => void onPick(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2"
              >
                {employees.map((person) => (
                  <option key={person.id} value={person.id}>
                    {label(person)}
                  </option>
                ))}
              </select>
            </label>

            <PhotoField
              objectKey={cards.saudi_id_key}
              pendingFile={iqamaFile}
              onPick={setIqamaFile}
              preset="document"
              label={t.cards.iqamaPhoto}
              pendingLabel={t.cards.photoPending}
              uploadLabel={t.cards.photoUpload}
              changeLabel={t.cards.photoChange}
            />
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.cards.iqama}</span>
              <input
                type="date"
                value={cards.saudi_id_expiry}
                onChange={(event) =>
                  setCards((current) => ({
                    ...current,
                    saudi_id_expiry: event.target.value,
                  }))
                }
                className={fieldClass}
              />
              {iqamaHijri && (
                <span className="block text-xs text-slate-500">
                  {t.cards.hijriHint}: {iqamaHijri}
                </span>
              )}
            </label>

            <PhotoField
              objectKey={cards.baladiya_key}
              pendingFile={baladiyaFile}
              onPick={setBaladiyaFile}
              preset="document"
              label={t.cards.baladiyaPhoto}
              pendingLabel={t.cards.photoPending}
              uploadLabel={t.cards.photoUpload}
              changeLabel={t.cards.photoChange}
            />
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.cards.baladiya}</span>
              <input
                type="date"
                value={cards.baladiya_expiry}
                onChange={(event) =>
                  setCards((current) => ({
                    ...current,
                    baladiya_expiry: event.target.value,
                  }))
                }
                className={fieldClass}
              />
              {baladiyaHijri && (
                <span className="block text-xs text-slate-500">
                  {t.cards.hijriHint}: {baladiyaHijri}
                </span>
              )}
            </label>

            {saved && <p className="text-sm text-emerald-700">{t.cards.saved}</p>}
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={saving}
              className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? t.common.loading : t.cards.save}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

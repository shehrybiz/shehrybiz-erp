"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { getMyAssignedStore, submitPendingEmployee } from "./api";
import type { ShopOption } from "./types";

const fieldClass =
  "min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2";

export function StoreAddEmployeeForm() {
  const { t, dir } = useLanguage();
  const [shop, setShop] = useState<ShopOption | null>(null);
  const [loadingShop, setLoadingShop] = useState(true);
  const [shopError, setShopError] = useState<string | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [job, setJob] = useState("");
  const [joining, setJoining] = useState("");
  const [iqama, setIqama] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMyAssignedStore()
      .then((row) => {
        if (!active) return;
        setShop(row);
        if (!row) setShopError(t.storeAdd.noShop);
      })
      .catch(() => {
        if (active) setShopError(t.storeAdd.loadShopError);
      })
      .finally(() => {
        if (active) setLoadingShop(false);
      });
    return () => {
      active = false;
    };
  }, [t.storeAdd.loadShopError, t.storeAdd.noShop]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSuccess(null);
    if (!nameEn.trim()) {
      setError(t.employees.nameRequired);
      return;
    }
    if (!shop) {
      setError(t.storeAdd.noShop);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const saved = await submitPendingEmployee(
        {
          name_en: nameEn,
          name_ar: nameAr,
          email,
          date_of_joining: joining,
          iqama_number: iqama,
          phone,
          job_position: job,
        },
        shop.id,
      );
      setSuccess(
        t.storeAdd.success.replace("{code}", saved.employee_code ?? "—"),
      );
      setNameEn("");
      setNameAr("");
      setPhone("");
      setEmail("");
      setJob("");
      setJoining("");
      setIqama("");
    } catch {
      setError(t.storeAdd.saveError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Link
        href="/home"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
        {t.common.back}
      </Link>

      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-xl border border-[var(--erp-border)] bg-white p-5"
      >
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{t.store.tiles.addEmployee}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.storeAdd.subtitle}</p>
        </div>

        {loadingShop ? (
          <p className="text-sm text-slate-500">{t.common.loading}</p>
        ) : shop ? (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {t.employees.shop}:{" "}
            <span className="font-medium">
              {shop.store_code ? `${shop.store_code} · ` : ""}
              {shop.name_en}
            </span>
          </p>
        ) : (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {shopError ?? t.storeAdd.noShop}
          </p>
        )}

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.employees.nameEn}</span>
          <input
            required
            value={nameEn}
            onChange={(event) => setNameEn(event.target.value)}
            className={fieldClass}
            disabled={!shop}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.employees.nameAr}</span>
          <input
            value={nameAr}
            onChange={(event) => setNameAr(event.target.value)}
            className={fieldClass}
            disabled={!shop}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.employees.job}</span>
          <input
            value={job}
            onChange={(event) => setJob(event.target.value)}
            className={fieldClass}
            disabled={!shop}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.employees.phone}</span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              className={fieldClass}
              disabled={!shop}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.employees.email}</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClass}
              disabled={!shop}
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.employees.iqama}</span>
            <input
              value={iqama}
              onChange={(event) => setIqama(event.target.value)}
              className={fieldClass}
              disabled={!shop}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.employees.joining}</span>
            <input
              type="date"
              value={joining}
              onChange={(event) => setJoining(event.target.value)}
              className={fieldClass}
              disabled={!shop}
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || !shop}
          className="flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? t.common.loading : t.storeAdd.submit}
        </button>
      </form>
    </div>
  );
}

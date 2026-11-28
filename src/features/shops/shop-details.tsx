"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { getShop, safeMapUrl } from "./api";
import { ShopPhotoSlot } from "./shop-card";
import { ArchiveShopDialog, ShopFormDialog } from "./shop-dialogs";
import type { Shop } from "./types";

export function ShopDetails({ id }: { id: string }) {
  const { t, dir } = useLanguage();
  const router = useRouter();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    let active = true;
    getShop(id)
      .then((row) => {
        if (!active) return;
        setShop(row);
        if (!row) setError(t.shops.notFound);
      })
      .catch(() => {
        if (active) setError(t.shops.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, t.shops.loadError, t.shops.notFound]);

  if (loading) {
    return <p className="text-sm text-slate-500">{t.common.loading}</p>;
  }

  if (!shop) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error ?? t.shops.notFound}
        </p>
      </div>
    );
  }

  const added = new Intl.DateTimeFormat(dir === "rtl" ? "ar" : "en", {
    dateStyle: "medium",
  }).format(new Date(shop.created_at));
  const mapUrl = safeMapUrl(shop.google_map_url);
  const expiries = [
    [t.shops.crExpiry, shop.cr_expiry],
    [t.shops.licenseExpiry, shop.license_expiry],
    [t.shops.rentExpiry, shop.rent_expiry],
  ] as const;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackLink />
      <article className="space-y-5 rounded-xl border border-[var(--erp-border)] bg-white p-5">
        <ShopPhotoSlot photoKey={shop.photo_key} name={shop.name_en} variant="wide" />
        <div className="space-y-2">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">{shop.name_en}</h2>
          {shop.name_ar && <p className="text-lg text-slate-600">{shop.name_ar}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-sm tabular-nums text-slate-700">
              {t.shops.code}: {shop.store_code ?? "—"}
            </span>
            {shop.category && (
              <span className="rounded-lg bg-[var(--erp-primary)]/10 px-2 py-1 text-sm font-medium text-[var(--erp-primary)]">
                {shop.category}
              </span>
            )}
          </div>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">{t.shops.created}</dt>
            <dd className="mt-1 font-medium tabular-nums text-slate-900">{added}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t.shops.map}</dt>
            <dd className="mt-1">
              {mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--erp-primary)] underline-offset-4 hover:underline"
                >
                  <MapPin className="size-4" />
                  {t.shops.openMap}
                </a>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </dd>
          </div>
          {expiries.map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-500">{label}</dt>
              <dd className="mt-1 font-medium tabular-nums text-slate-900">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700"
          >
            {t.shops.edit}
          </button>
          <button
            type="button"
            onClick={() => setArchiving(true)}
            className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-medium text-red-700"
          >
            {t.shops.archive}
          </button>
        </div>
      </article>
      {editing && (
        <ShopFormDialog
          shop={shop}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setShop(saved);
            setEditing(false);
          }}
        />
      )}
      {archiving && (
        <ArchiveShopDialog
          shop={shop}
          onClose={() => setArchiving(false)}
          onArchived={() => router.replace("/shops")}
        />
      )}
    </div>
  );
}

function BackLink() {
  const { t, dir } = useLanguage();
  return (
    <Link
      href="/shops"
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700"
    >
      <ArrowLeft className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
      {t.common.back}
    </Link>
  );
}

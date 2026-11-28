"use client";

import Link from "next/link";
import { MapPin, Pencil, PieChart, Trash2 } from "lucide-react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import { safeMapUrl } from "./api";
import type { Shop } from "./types";

const actionClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--erp-border)] bg-white";

export function ShopPhotoSlot({
  photoKey,
  name,
  variant = "wide",
}: {
  photoKey?: string | null;
  name: string;
  variant?: "card" | "wide";
}) {
  const { t } = useLanguage();
  const isCard = variant === "card";

  return (
    <div
      className={
        isCard
          ? "mx-auto aspect-square w-[168px] overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50"
          : "overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50"
      }
    >
      <PrivateR2Image
        objectKey={photoKey}
        alt={name}
        className={isCard ? "h-full w-full object-cover" : "h-36 w-full object-cover"}
        fallback={
          <div
            className={
              isCard
                ? "flex h-full items-center justify-center px-3 text-center text-sm text-slate-500"
                : "flex h-36 items-center justify-center border border-dashed border-[var(--erp-border)] px-4 text-center text-sm text-slate-500"
            }
          >
            {t.shops.photoPending}
          </div>
        }
      />
    </div>
  );
}

export function ShopCard({
  shop,
  onEdit,
  onArchive,
}: {
  shop: Shop;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const { t, dir } = useLanguage();
  const mapUrl = safeMapUrl(shop.google_map_url);
  const displayName = dir === "rtl" && shop.name_ar ? shop.name_ar : shop.name_en;

  return (
    <article className="flex flex-col items-center gap-4 rounded-xl border border-[var(--erp-border)] bg-white p-5 text-center">
      <ShopPhotoSlot photoKey={shop.photo_key} name={displayName} variant="card" />

      <div className="w-full space-y-1.5">
        <p className="font-mono text-sm tabular-nums text-slate-800">
          {shop.store_code ?? "—"}
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{displayName}</h2>
        {dir !== "rtl" && shop.name_ar ? (
          <p className="text-sm text-slate-500">{shop.name_ar}</p>
        ) : null}
        {dir === "rtl" && shop.name_en && shop.name_ar ? (
          <p className="text-sm text-slate-500">{shop.name_en}</p>
        ) : null}
        {shop.category ? (
          <span className="inline-flex rounded-lg bg-[var(--erp-primary)]/10 px-2.5 py-1 text-sm font-medium text-[var(--erp-primary)]">
            {shop.category}
          </span>
        ) : null}
      </div>

      <div className="mt-auto grid w-full grid-cols-2 gap-2">
        {mapUrl ? (
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={t.shops.openMap}
            title={t.shops.openMap}
            className={`${actionClass} text-emerald-600`}
          >
            <MapPin className="size-5" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-label={t.shops.openMap}
            title={t.shops.openMap}
            className={`${actionClass} text-emerald-600 opacity-40`}
          >
            <MapPin className="size-5" />
          </button>
        )}
        <button
          type="button"
          onClick={onEdit}
          aria-label={t.shops.edit}
          title={t.shops.edit}
          className={`${actionClass} text-sky-500`}
        >
          <Pencil className="size-5" />
        </button>
        <Link
          href={`/shops/${shop.id}`}
          aria-label={t.shops.details}
          title={t.shops.details}
          className={`${actionClass} text-amber-500`}
        >
          <PieChart className="size-5" />
        </Link>
        <button
          type="button"
          onClick={onArchive}
          aria-label={t.shops.archive}
          title={t.shops.archive}
          className={`${actionClass} border-red-200 text-red-600`}
        >
          <Trash2 className="size-5" />
        </button>
      </div>
    </article>
  );
}

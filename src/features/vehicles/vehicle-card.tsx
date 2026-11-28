"use client";

import { Pencil, Trash2 } from "lucide-react";
import { PrivateR2Image } from "@/components/media/private-r2-image";
import { useLanguage } from "@/contexts/language-context";
import { daysUntil, expiryTone, TONE_CLASS } from "./expiry";
import type { Vehicle } from "./types";

function ExpiryChip({
  label,
  expiry,
}: {
  label: string;
  expiry: string | null;
}) {
  const days = daysUntil(expiry);
  const tone = expiryTone(days);
  const daysText =
    days === null ? "—" : days < 0 ? `${days}d` : days === 0 ? "0d" : `${days}d`;

  return (
    <span
      className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2 text-xs font-semibold tabular-nums ${TONE_CLASS[tone]}`}
    >
      {label}: {expiry ?? "—"} ({daysText})
    </span>
  );
}

export function VehicleCard({
  vehicle,
  onEdit,
  onArchive,
}: {
  vehicle: Vehicle;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const { t, dir } = useLanguage();
  const shop = vehicle.store;
  const driver = vehicle.driver;
  const shopName = shop
    ? dir === "rtl" && shop.name_ar
      ? shop.name_ar
      : shop.name_en
    : null;
  const driverName = driver
    ? dir === "rtl" && driver.name_ar
      ? driver.name_ar
      : driver.name_en
    : null;
  const title = vehicle.plate_en || vehicle.plate_ar || vehicle.model || "—";

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-[var(--erp-border)] bg-white p-4">
      <div className="overflow-hidden rounded-xl border border-[var(--erp-border)] bg-slate-50">
        <PrivateR2Image
          objectKey={vehicle.photo_key}
          alt={title}
          className="h-36 w-full"
          fallback={
            <div className="flex h-36 items-center justify-center px-4 text-center text-sm text-slate-500">
              {t.vehicles.photoPending}
            </div>
          }
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {vehicle.plate_en || "—"}
          </h2>
          <span
            className={`rounded-lg px-2 py-1 text-xs font-semibold ${
              vehicle.status === "active"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {vehicle.status === "active" ? t.vehicles.statusActive : t.vehicles.statusInactive}
          </span>
        </div>
        {vehicle.plate_ar && (
          <p className="text-base font-medium text-slate-700">{vehicle.plate_ar}</p>
        )}
        {vehicle.model && <p className="text-sm text-slate-600">{vehicle.model}</p>}
        {vehicle.chassis_no && (
          <p className="font-mono text-xs tabular-nums text-slate-500">
            {t.vehicles.chassis}: {vehicle.chassis_no}
          </p>
        )}
        {shopName && (
          <p className="text-sm text-slate-600">
            {t.vehicles.shop}: {shopName}
            {shop?.store_code ? ` (${shop.store_code})` : ""}
          </p>
        )}
        {driverName && (
          <p className="text-sm text-slate-600">
            {t.vehicles.driver}: {driverName}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <ExpiryChip label={t.vehicles.istimara} expiry={vehicle.istimara_expiry} />
        <ExpiryChip label={t.vehicles.insurance} expiry={vehicle.insurance_expiry} />
        <ExpiryChip label={t.vehicles.fahas} expiry={vehicle.fahas_expiry} />
        <ExpiryChip label={t.vehicles.operatingCard} expiry={vehicle.operating_card_expiry} />
      </div>

      <div className="mt-auto flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          aria-label={t.vehicles.edit}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--erp-border)] text-sm font-medium text-slate-700"
        >
          <Pencil className="size-4" />
          {t.vehicles.edit}
        </button>
        <button
          type="button"
          onClick={onArchive}
          aria-label={t.vehicles.archive}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-red-200 text-red-700"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </article>
  );
}

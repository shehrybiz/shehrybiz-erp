"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { ListPager } from "@/components/list-pager";
import { useLanguage } from "@/contexts/language-context";
import { useExportLoadState, useRegisterPageExport } from "@/features/printing/export-context";
import { EXPORT_LIST_CAP } from "@/lib/list-page";
import {
  listDriverOptions,
  listShopOptions,
  listVehicles,
  listVehiclesForExport,
} from "./api";
import { VehicleCard } from "./vehicle-card";
import { VehicleArchiveDialog, VehicleFormDialog } from "./vehicle-dialogs";
import type { DriverRef, ShopRef, Vehicle } from "./types";

export function VehiclesScreen() {
  const { t } = useLanguage();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [exportRows, setExportRows] = useState<Vehicle[]>([]);
  const [exportTruncated, setExportTruncated] = useState(false);
  const {
    ready: exportReady,
    error: exportError,
    begin: beginExportLoad,
    loaded: markExportLoaded,
    fail: markExportFailed,
  } = useExportLoadState();
  const [shops, setShops] = useState<ShopRef[]>([]);
  const [drivers, setDrivers] = useState<DriverRef[]>([]);
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [editor, setEditor] = useState<Vehicle | "new" | null>(null);
  const [archive, setArchive] = useState<Vehicle | null>(null);
  const [exportTick, setExportTick] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(queryInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  useEffect(() => {
    let active = true;
    Promise.all([listShopOptions(), listDriverOptions()])
      .then(([shopRows, driverRows]) => {
        if (!active) return;
        setShops(shopRows);
        setDrivers(driverRows);
      })
      .catch(() => {
        if (active) setOptionsError(t.vehicles.optionsLoadError);
      });
    return () => {
      active = false;
    };
  }, [t.vehicles.optionsLoadError]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listVehicles({ page, q: query });
      setVehicles(result.rows);
      setHasMore(result.hasMore);
    } catch {
      setError(t.vehicles.loadError);
      setVehicles([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [page, query, t.vehicles.loadError]);

  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (!cancelled) void load();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [load]);

  useEffect(() => {
    let active = true;
    beginExportLoad();
    listVehiclesForExport({ q: query })
      .then((result) => {
        if (!active) return;
        setExportRows(result.rows);
        setExportTruncated(result.truncated);
        markExportLoaded();
      })
      .catch(() => {
        if (!active) return;
        setExportRows([]);
        setExportTruncated(false);
        markExportFailed();
      });
    return () => {
      active = false;
    };
  }, [beginExportLoad, markExportFailed, markExportLoaded, query, exportTick]);

  useRegisterPageExport(
    () => exportReady ? ({
      title: t.admin.menu.vehicles,
      filename: "vehicles",
      columns: [
        { key: "plate", header: t.vehicles.plateEn },
        { key: "model", header: t.vehicles.model },
        { key: "chassis", header: t.vehicles.chassis },
        { key: "shop", header: t.vehicles.shop },
        { key: "driver", header: t.vehicles.driver },
        { key: "istimara", header: t.vehicles.istimara },
        { key: "insurance", header: t.vehicles.insurance },
        { key: "status", header: t.vehicles.status },
      ],
      rows: exportRows.map((row) => ({
        plate: row.plate_en,
        model: row.model,
        chassis: row.chassis_no,
        shop: row.store?.name_en ?? "",
        driver: row.driver?.name_en ?? "",
        istimara: row.istimara_expiry,
        insurance: row.insurance_expiry,
        status: row.status,
      })),
    }) : null,
    undefined,
    () => exportError,
  );

  const hasFilters = Boolean(query.trim());

  return (
    <div className="space-y-4">
      {optionsError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {optionsError}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={queryInput}
          onChange={(event) => setQueryInput(event.target.value)}
          placeholder={t.vehicles.search}
          aria-label={t.vehicles.search}
          className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2 sm:max-w-md"
        />
        <button
          type="button"
          onClick={() => setEditor("new")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white"
        >
          <Plus className="size-4" />
          {t.vehicles.add}
        </button>
      </div>

      <p className="text-sm text-slate-500">{t.vehicles.expiryLegend}</p>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {exportTruncated ? (
        <p className="text-sm text-amber-700">
          {t.common.exportTruncated.replace("{n}", String(EXPORT_LIST_CAP))}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : vehicles.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {hasFilters ? t.vehicles.emptySearch : t.vehicles.empty}
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onEdit={() => setEditor(vehicle)}
                onArchive={() => setArchive(vehicle)}
              />
            ))}
          </div>
          <ListPager
            page={page}
            hasMore={hasMore}
            prevLabel={t.common.prev}
            nextLabel={t.common.next}
            pageLabel={t.common.page}
            onPrev={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() => setPage((current) => current + 1)}
          />
        </>
      )}

      {editor && (
        <VehicleFormDialog
          vehicle={editor === "new" ? null : editor}
          shops={shops}
          drivers={drivers}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setExportTick((n) => n + 1);
            void load();
          }}
        />
      )}

      {archive && (
        <VehicleArchiveDialog
          vehicle={archive}
          onClose={() => setArchive(null)}
          onArchived={() => {
            setArchive(null);
            setExportTick((n) => n + 1);
            void load();
          }}
        />
      )}
    </div>
  );
}

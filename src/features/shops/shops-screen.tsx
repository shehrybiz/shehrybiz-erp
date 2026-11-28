"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Tags } from "lucide-react";
import { ListPager } from "@/components/list-pager";
import { useLanguage } from "@/contexts/language-context";
import { useExportLoadState, useRegisterPageExport } from "@/features/printing/export-context";
import { LabelsDialog } from "@/features/printing/labels-dialog";
import { EXPORT_LIST_CAP } from "@/lib/list-page";
import { listShops, listShopsForExport } from "./api";
import { ShopCard } from "./shop-card";
import { ArchiveShopDialog, ShopFormDialog } from "./shop-dialogs";
import type { Shop } from "./types";

export function ShopsScreen() {
  const { t } = useLanguage();
  const [shops, setShops] = useState<Shop[]>([]);
  const [exportRows, setExportRows] = useState<Shop[]>([]);
  const [exportTruncated, setExportTruncated] = useState(false);
  const {
    ready: exportReady,
    error: exportError,
    begin: beginExportLoad,
    loaded: markExportLoaded,
    fail: markExportFailed,
  } = useExportLoadState();
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formShop, setFormShop] = useState<Shop | null | "new">(null);
  const [archiveTarget, setArchiveTarget] = useState<Shop | null>(null);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [exportTick, setExportTick] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(queryInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listShops({ page, q: query });
      setShops(result.rows);
      setHasMore(result.hasMore);
    } catch {
      setError(t.shops.loadError);
      setShops([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [page, query, t.shops.loadError]);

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
    listShopsForExport({ q: query })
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
      title: t.admin.menu.shops,
      filename: "shops",
      columns: [
        { key: "code", header: t.shops.code },
        { key: "name", header: t.shops.nameEn },
        { key: "category", header: t.shops.category },
        { key: "cr", header: t.shops.crExpiry },
        { key: "license", header: t.shops.licenseExpiry },
        { key: "rent", header: t.shops.rentExpiry },
      ],
      rows: exportRows.map((row) => ({
        code: row.store_code,
        name: row.name_en,
        category: row.category,
        cr: row.cr_expiry,
        license: row.license_expiry,
        rent: row.rent_expiry,
      })),
    }) : null,
    undefined,
    () => exportError,
  );

  const hasFilters = Boolean(query.trim());

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={queryInput}
          onChange={(event) => setQueryInput(event.target.value)}
          placeholder={t.shops.search}
          aria-label={t.shops.search}
          className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2 sm:max-w-md"
        />
        <button
          type="button"
          onClick={() => setLabelsOpen(true)}
          disabled={exportRows.length === 0}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-4 text-sm font-semibold text-slate-800 disabled:opacity-60"
        >
          <Tags className="size-4" />
          {t.labels.open}
        </button>
        <button
          type="button"
          onClick={() => setFormShop("new")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white"
        >
          <Plus className="size-4" />
          {t.shops.add}
        </button>
      </div>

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
      ) : shops.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {hasFilters ? t.shops.emptySearch : t.shops.empty}
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                onEdit={() => setFormShop(shop)}
                onArchive={() => setArchiveTarget(shop)}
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

      {formShop !== null && (
        <ShopFormDialog
          shop={formShop === "new" ? null : formShop}
          onClose={() => setFormShop(null)}
          onSaved={() => {
            setFormShop(null);
            setExportTick((n) => n + 1);
            void load();
          }}
        />
      )}
      {archiveTarget && (
        <ArchiveShopDialog
          shop={archiveTarget}
          onClose={() => setArchiveTarget(null)}
          onArchived={() => {
            setArchiveTarget(null);
            setExportTick((n) => n + 1);
            void load();
          }}
        />
      )}
      {labelsOpen ? (
        <LabelsDialog
          employees={exportRows.map((shop) => ({
            id: shop.id,
            employee_code: shop.store_code,
            name_en: shop.name_en,
            name_ar: shop.name_ar,
            job_position: shop.category,
            store: null,
          }))}
          onClose={() => setLabelsOpen(false)}
        />
      ) : null}
    </div>
  );
}

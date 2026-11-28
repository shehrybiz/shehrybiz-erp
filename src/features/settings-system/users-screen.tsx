"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useExportLoadState, useRegisterPageExport } from "@/features/printing/export-context";
import { EXPORT_LIST_CAP } from "@/lib/list-page";
import { listShopsForUsers, listUsers, listUsersForExport } from "./api";
import { UserArchiveDialog, UserFormDialog } from "./user-dialogs";
import type { AppUser, SettingsShopRef } from "./types";

export function UsersScreen() {
  const { t, dir } = useLanguage();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [shops, setShops] = useState<SettingsShopRef[]>([]);
  const [shopLoadFailed, setShopLoadFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<AppUser | "new" | null>(null);
  const [archive, setArchive] = useState<AppUser | null>(null);
  const [exportRows, setExportRows] = useState<AppUser[]>([]);
  const [exportTruncated, setExportTruncated] = useState(false);
  const {
    ready: exportReady,
    error: exportError,
    begin: beginExportLoad,
    loaded: markExportLoaded,
    fail: markExportFailed,
  } = useExportLoadState();
  const [exportTick, setExportTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([listUsers(), listShopsForUsers()])
      .then(([usersResult, shopsResult]) => {
        if (!active) return;
        if (usersResult.status === "fulfilled") {
          setUsers(usersResult.value);
          setError(null);
        } else {
          setError(t.settings.loadError);
        }
        if (shopsResult.status === "fulfilled") {
          setShops(shopsResult.value);
          setShopLoadFailed(false);
        } else {
          setShops([]);
          setShopLoadFailed(true);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.settings.loadError]);

  useEffect(() => {
    let active = true;
    beginExportLoad();
    listUsersForExport()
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
  }, [beginExportLoad, markExportFailed, markExportLoaded, exportTick]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((user) =>
      [user.full_name, user.email, user.role, user.store?.name_en, user.store?.name_ar, user.store?.store_code]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(needle)),
    );
  }, [query, users]);

  const exportVisible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return exportRows;
    return exportRows.filter((user) =>
      [user.full_name, user.email, user.role, user.store?.name_en, user.store?.name_ar, user.store?.store_code]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(needle)),
    );
  }, [exportRows, query]);

  useRegisterPageExport(
    () => exportReady ? ({
      title: t.settings.title,
      filename: "users",
      columns: [
        { key: "name", header: t.settings.fullName },
        { key: "email", header: t.settings.email },
        { key: "role", header: t.settings.role },
        { key: "shop", header: t.settings.shop },
        { key: "active", header: t.settings.active },
      ],
      rows: exportVisible.map((user) => ({
        name: user.full_name ?? "",
        email: user.email,
        role: user.role === "admin" ? t.settings.roleAdmin : t.settings.roleStore,
        shop: user.store?.name_en ?? "",
        active: user.is_active ? t.settings.active : t.settings.inactive,
      })),
    }) : null,
    undefined,
    () => exportError,
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.settings.subtitle}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.settings.search}
          aria-label={t.settings.search}
          className="min-h-11 w-full rounded-xl border border-[var(--erp-border)] bg-white px-3 text-base text-slate-900 outline-none ring-[var(--erp-primary)] focus:ring-2 sm:max-w-md"
        />
        <button
          type="button"
          onClick={() => setEditor("new")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--erp-primary)] px-4 text-sm font-semibold text-white"
        >
          <Plus className="size-4" />
          {t.settings.addUser}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {shopLoadFailed && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {t.settings.shopLoadError}
        </p>
      )}

      {exportTruncated ? (
        <p className="text-sm text-amber-700">
          {t.common.exportTruncated.replace("{n}", String(EXPORT_LIST_CAP))}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">{t.common.loading}</p>
      ) : visible.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {users.length === 0 ? t.settings.empty : t.settings.emptySearch}
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map((user) => {
            const shopName =
              dir === "rtl" && user.store?.name_ar ? user.store.name_ar : user.store?.name_en;
            return (
              <article
                key={user.id}
                className="flex flex-col gap-3 rounded-xl border border-[var(--erp-border)] bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-semibold text-slate-900">{user.full_name || "—"}</p>
                  <p className="text-sm text-slate-600">{user.email || "—"}</p>
                  <p className="text-sm text-slate-500">
                    {user.role === "admin" ? t.settings.roleAdmin : t.settings.roleStore}
                    {user.role === "store_user" ? ` · ${shopName ?? "—"}` : ""}
                  </p>
                  <p
                    className={`text-xs font-semibold ${
                      user.is_active ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {user.is_active ? t.settings.active : t.settings.inactive}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditor(user)}
                    aria-label={t.settings.editUser}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--erp-border)] text-slate-700"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchive(user)}
                    aria-label={t.settings.archive}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-amber-200 text-amber-800"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editor !== null && (
        <UserFormDialog
          user={editor === "new" ? null : editor}
          shops={shops}
          shopLoadFailed={shopLoadFailed}
          onClose={() => setEditor(null)}
          onSaved={(saved) => {
            setUsers((current) => {
              const next = current.filter((row) => row.id !== saved.id);
              next.unshift(saved);
              return next.sort((a, b) =>
                (a.full_name ?? "").localeCompare(b.full_name ?? ""),
              );
            });
            setEditor(null);
            setExportTick((n) => n + 1);
          }}
        />
      )}

      {archive && (
        <UserArchiveDialog
          user={archive}
          onClose={() => setArchive(null)}
          onArchived={(id) => {
            setUsers((current) => current.filter((row) => row.id !== id));
            setArchive(null);
            setExportTick((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

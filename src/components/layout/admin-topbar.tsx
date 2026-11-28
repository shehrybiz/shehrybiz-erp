"use client";

import { useEffect } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { useLanguage } from "@/contexts/language-context";
import { usePageExport } from "@/features/printing/export-context";
import { AdminLogoMenuButton } from "./admin-sidebar";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";

export function AdminTopbar({ title }: { title: string }) {
  const { t } = useLanguage();
  const { print, exportPdf, exportExcel, exportCsv, busy, message, clearMessage } =
    usePageExport();

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => clearMessage(), 3500);
    return () => window.clearTimeout(timer);
  }, [clearMessage, message]);

  return (
    <header className="admin-no-print sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur-xl dark:border-slate-200/10 dark:bg-[#0F2136]/90">
      <div className="flex min-w-0 items-center gap-2.5">
        <AdminLogoMenuButton className="lg:hidden" />
        <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-200/15 dark:bg-[#0A1624]">
          <button
            type="button"
            onClick={print}
            disabled={busy}
            className="min-h-11 rounded-lg px-3 text-xs font-medium text-slate-700 hover:bg-white disabled:opacity-60 dark:text-slate-200 dark:hover:bg-[#162D47]"
          >
            {t.toolbar.print}
          </button>
          <button
            type="button"
            onClick={() => void exportPdf()}
            disabled={busy}
            className="min-h-11 rounded-lg px-3 text-xs font-medium text-rose-600 hover:bg-white disabled:opacity-60 dark:text-rose-300 dark:hover:bg-[#162D47]"
          >
            {t.toolbar.pdf}
          </button>
          <button
            type="button"
            onClick={exportExcel}
            disabled={busy}
            className="min-h-11 rounded-lg px-3 text-xs font-medium text-emerald-700 hover:bg-white disabled:opacity-60 dark:text-emerald-300 dark:hover:bg-[#162D47]"
          >
            {t.toolbar.excel}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={busy}
            className="min-h-11 rounded-lg px-3 text-xs font-medium text-slate-700 hover:bg-white disabled:opacity-60 dark:text-slate-200 dark:hover:bg-[#162D47]"
          >
            {t.toolbar.csv}
          </button>
        </div>
        <ThemeToggle />
        <LanguageSwitcher />
        <LogoutButton />
      </div>
      {message ? (
        <p role="status" className="w-full text-sm text-amber-700 dark:text-amber-300">
          {message === "pdfError"
            ? t.toolbar.pdfError
            : message === "exportError"
              ? t.common.exportLoadError
              : t.toolbar.nothing}
        </p>
      ) : null}
    </header>
  );
}

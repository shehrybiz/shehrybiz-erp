"use client";

import { useLanguage } from "@/contexts/language-context";

export function PlaceholderPage({ title }: { title?: string }) {
  const { t } = useLanguage();
  return (
    <div className="rounded-xl border border-[var(--erp-border)] bg-white p-8">
      {title && (
        <h2 className="mb-2 text-lg font-semibold text-slate-900">{title}</h2>
      )}
      <p className="text-slate-500">{t.common.comingSoon}</p>
    </div>
  );
}

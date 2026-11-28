"use client";

import { StoreHomeGrid } from "@/components/layout/store-home-grid";
import { useLanguage } from "@/contexts/language-context";

export default function StoreHomePage() {
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">{t.store.homeTitle}</h1>
      <StoreHomeGrid />
    </div>
  );
}

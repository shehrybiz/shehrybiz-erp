"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

export function StoreStubPage({ title }: { title: string }) {
  const { t, dir } = useLanguage();

  return (
    <div className="space-y-4">
      <Link
        href="/home"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--erp-border)] bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft
          className={`size-4 ${dir === "rtl" ? "rotate-180" : ""}`}
        />
        {t.common.back}
      </Link>
      <div className="rounded-xl border border-[var(--erp-border)] bg-white p-6">
        <h1 className="mb-2 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="text-slate-500">{t.common.comingSoon}</p>
      </div>
    </div>
  );
}

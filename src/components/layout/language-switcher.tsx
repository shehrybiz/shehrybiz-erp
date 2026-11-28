"use client";

import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={cn(
        "inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-200/15 dark:bg-[#0A1624]",
        className,
      )}
      role="group"
      aria-label="Language"
      dir="ltr"
    >
      <button
        type="button"
        className={cn(
          "min-h-11 min-w-11 rounded-lg px-3 text-sm font-medium transition-colors",
          lang === "en"
            ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#0A1624]"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
        )}
        onClick={() => setLang("en")}
      >
        EN
      </button>
      <button
        type="button"
        className={cn(
          "min-h-11 min-w-11 rounded-lg px-3 text-sm font-medium transition-colors",
          lang === "ar"
            ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#0A1624]"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
        )}
        onClick={() => setLang("ar")}
      >
        العربية
      </button>
    </div>
  );
}

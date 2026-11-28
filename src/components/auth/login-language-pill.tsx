"use client";

import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

export function LoginLanguagePill() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.common.language}
      dir="ltr"
      className="inline-flex items-center rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-md dark:border-slate-200/15 dark:bg-[#0F2136]/90"
    >
      <button
        type="button"
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
        className={cn(
          "min-h-[34px] rounded-lg px-3 text-xs font-semibold tracking-wide transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/40",
          lang === "en"
            ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#0A1624] shadow-sm"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
        )}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={lang === "ar"}
        onClick={() => setLang("ar")}
        className={cn(
          "min-h-[34px] rounded-lg px-3 font-[family-name:var(--font-login-arabic)] text-xs font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/40",
          lang === "ar"
            ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#0A1624] shadow-sm"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
        )}
      >
        العربية
      </button>
    </div>
  );
}

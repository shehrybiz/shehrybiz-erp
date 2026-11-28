"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import {
  getAppThemeIsDark,
  getAppThemeServerSnapshot,
  setAppThemeIsDark,
  subscribeAppTheme,
} from "@/components/auth/login-theme";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useLanguage();
  const dark = useSyncExternalStore(
    subscribeAppTheme,
    getAppThemeIsDark,
    getAppThemeServerSnapshot,
  );

  const toggle = useCallback(() => {
    setAppThemeIsDark(!dark);
  }, [dark]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t.common.toggleTheme}
      title={t.common.toggleTheme}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border transition-colors",
        "border-slate-200 bg-white text-slate-700 hover:border-[#F59E0B]/50",
        "dark:border-slate-200/15 dark:bg-[#0A1624] dark:text-slate-200 dark:hover:border-[#F59E0B]/50",
        className,
      )}
    >
      {dark ? (
        <Sun className="size-[18px] text-[#FDE68A]" />
      ) : (
        <Moon className="size-[18px] text-[#152C5B]" />
      )}
    </button>
  );
}

export function useAppThemeDark() {
  return useSyncExternalStore(
    subscribeAppTheme,
    getAppThemeIsDark,
    getAppThemeServerSnapshot,
  );
}

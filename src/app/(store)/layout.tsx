"use client";

import { LogoutButton } from "@/components/auth/logout-button";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle, useAppThemeDark } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dark = useAppThemeDark();

  return (
    <div
      className={cn(
        "exec-shell flex min-h-full flex-1 flex-col",
        dark ? "dark bg-[#0A1624] text-slate-100" : "bg-[#F8FAFC] text-slate-900",
      )}
    >
      <header
        className={cn(
          "flex min-h-14 items-center justify-between border-b px-4 backdrop-blur-xl",
          dark
            ? "border-slate-200/10 bg-[#0F2136]/90"
            : "border-slate-200 bg-white/90",
        )}
      >
        <BrandLogo variant="wordmark" tone={dark ? "onDark" : "default"} />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 p-4">{children}</main>
    </div>
  );
}

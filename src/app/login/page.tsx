"use client";

import { Suspense, useCallback, useSyncExternalStore } from "react";
import { Moon, Sun, Users, TrendingUp, ShieldCheck } from "lucide-react";
import { ShehryBizAppIcon } from "@/components/brand/shehrybiz-app-icon";
import { LoginForm } from "@/components/auth/login-form";
import { LoginLanguagePill } from "@/components/auth/login-language-pill";
import {
  getLoginThemeIsDark,
  getLoginThemeServerSnapshot,
  setLoginThemeIsDark,
  subscribeLoginTheme,
} from "@/components/auth/login-theme";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const { t, lang } = useLanguage();
  const dark = useSyncExternalStore(
    subscribeLoginTheme,
    getLoginThemeIsDark,
    getLoginThemeServerSnapshot,
  );

  const toggleTheme = useCallback(() => {
    setLoginThemeIsDark(!dark);
  }, [dark]);

  return (
    <div
      className={cn(
        "login-shell min-h-[100dvh] w-full overflow-x-hidden bg-[#F4F7FB] text-slate-900 transition-colors duration-300 selection:bg-[#F59E0B]/30 selection:text-white dark:bg-[#0A1624] dark:text-slate-100",
        dark && "dark",
        lang === "ar" && "font-login-ar",
      )}
    >
      <div className="flex min-h-[100dvh] w-full flex-col lg:flex-row">
        <aside
          aria-label={t.appName}
          className="relative hidden flex-col justify-between overflow-hidden border-e border-slate-200/10 bg-gradient-to-br from-[#162D47] via-[#0F2136] to-[#0A1624] px-12 py-11 text-slate-100 lg:flex lg:min-h-[100dvh] lg:w-[48%] xl:px-16"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <div className="absolute -start-24 -top-28 size-80 rounded-full bg-[#2563EB]/20 blur-3xl" />
            <div className="absolute -end-20 top-1/3 size-72 rounded-full bg-[#F59E0B]/14 blur-3xl" />
            <div className="absolute -bottom-28 start-12 size-72 rounded-full bg-[#10B981]/12 blur-3xl" />
            <svg className="absolute inset-0 size-full opacity-[0.055]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="loginBrandGrid" width="44" height="44" patternUnits="userSpaceOnUse">
                  <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#CBD5E1" strokeWidth="0.75" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#loginBrandGrid)" />
            </svg>
            <div className="absolute inset-y-0 end-0 w-px bg-gradient-to-b from-transparent via-[#CBD5E1]/25 to-transparent" />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/15 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-md">
              <span className="size-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200/90">
                {t.login.brandKicker}
              </span>
            </div>
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
              {t.login.brandBody}
            </span>
          </div>

          <div className="relative z-10 my-auto flex flex-col items-start">
            <div className="flex items-center gap-6">
              <div className="group relative shrink-0">
                <div className="absolute -inset-2.5 rounded-[30px] bg-gradient-to-tr from-[#2563EB]/25 via-[#10B981]/10 to-[#F59E0B]/25 opacity-80 blur-xl transition-opacity duration-500 group-hover:opacity-100" />
                <ShehryBizAppIcon
                  className="relative h-[108px] w-[108px] xl:h-[116px] xl:w-[116px]"
                  title={t.appName}
                />
              </div>
              <div className="flex flex-col items-start">
                <h1
                  dir="ltr"
                  className="bg-gradient-to-b from-white via-[#E2E8F0] to-[#94A3B8] bg-clip-text text-4xl font-extrabold leading-none tracking-tight text-transparent drop-shadow-[0_4px_14px_rgba(0,0,0,0.52)] xl:text-[44px]"
                >
                  {t.appName}
                </h1>
                <p className="mt-2.5 max-w-xs text-[15px] font-normal leading-relaxed text-slate-300/90">
                  {t.login.tagline}
                </p>
              </div>
            </div>

            <div className="my-9 h-px w-full bg-gradient-to-r from-slate-200/20 via-slate-200/10 to-transparent" />

            <div className="flex w-full max-w-md flex-col gap-3.5">
              <HighlightCard
                tone="blue"
                icon={<Users className="size-5" strokeWidth={1.8} />}
                title={t.login.pointShops}
                body={t.login.highlight1Desc}
              />
              <HighlightCard
                tone="emerald"
                icon={<TrendingUp className="size-5" strokeWidth={1.8} />}
                title={t.login.pointMoney}
                body={t.login.highlight2Desc}
              />
              <HighlightCard
                tone="gold"
                icon={<ShieldCheck className="size-5" strokeWidth={1.8} />}
                title={t.login.pointAccess}
                body={t.login.highlight3Desc}
              />
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-slate-200/10 pt-6 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#10B981]" />
              {t.login.systemsOperational}
            </span>
            <span className="text-slate-500">{t.login.encryptedAccess}</span>
          </div>
        </aside>

        <main className="relative flex min-h-[100dvh] w-full flex-1 flex-col justify-between bg-[#F4F7FB] px-4 py-5 transition-colors duration-300 dark:bg-gradient-to-b dark:from-[#0A1624] dark:via-[#0F2136] dark:to-[#0A1624] sm:px-8 sm:py-7 lg:w-[52%] lg:px-14 lg:py-8">
          <div className="pointer-events-none absolute inset-0 hidden overflow-hidden dark:block" aria-hidden>
            <div className="absolute left-1/2 top-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#162D47]/40 blur-3xl" />
            <div className="absolute -top-20 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full bg-[#2563EB]/15 blur-3xl lg:hidden" />
          </div>

          <header className="relative z-20 mx-auto flex w-full max-w-[420px] items-center justify-between gap-3 lg:max-w-none lg:justify-end">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 lg:hidden">
              <span className="size-1.5 rounded-full bg-[#10B981]" />
              <span>{t.login.securePortal}</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <LoginLanguagePill />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={t.login.toggleTheme}
                className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white/95 px-2.5 text-slate-700 shadow-sm transition-all duration-200 hover:border-[#F59E0B]/60 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/40 dark:border-slate-200/15 dark:bg-[#0F2136]/90 dark:text-slate-200 dark:hover:border-[#F59E0B]/50 sm:px-3"
              >
                <Sun className="hidden size-[18px] text-[#FDE68A] dark:block" />
                <Moon className="block size-[18px] text-[#162D47] dark:hidden" />
              </button>
            </div>
          </header>

          <div className="relative z-10 mx-auto my-auto w-full max-w-[420px] py-5 sm:py-6">
            <div className="mb-5 flex flex-col items-center text-center sm:mb-6 lg:hidden">
              <div className="relative mb-3">
                <div className="absolute -inset-2 rounded-[22px] bg-gradient-to-tr from-[#2563EB]/25 via-[#10B981]/10 to-[#F59E0B]/25 opacity-80 blur-lg" />
                <ShehryBizAppIcon
                  className="relative size-16 drop-shadow-[0_10px_18px_rgba(10,22,36,0.45)]"
                  title={t.appName}
                />
              </div>
              <span
                dir="ltr"
                className="bg-gradient-to-b from-[#0A1624] via-[#162D47] to-[#334155] bg-clip-text text-[26px] font-extrabold leading-tight tracking-tight text-transparent dark:from-white dark:via-[#E2E8F0] dark:to-[#94A3B8]"
              >
                {t.appName}
              </span>
              <p className="mt-1 max-w-[290px] text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[13px]">
                {t.login.tagline}
              </p>
            </div>

            <section className="shadow-login-card relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 backdrop-blur-xl transition-all duration-300 dark:border-slate-200/12 dark:bg-[#0F2136]/85 sm:p-8 lg:p-9">
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#2563EB]/80 via-[#10B981]/80 to-[#F59E0B]/90"
              />
              <div className="mb-6 text-start sm:mb-7">
                <h2 className="text-[22px] font-bold tracking-tight text-[#0A1624] dark:text-white sm:text-2xl">
                  {t.login.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.login.subtitle}
                </p>
              </div>
              <Suspense fallback={null}>
                <LoginForm />
              </Suspense>
            </section>
          </div>

          <footer className="relative z-10 w-full pt-3 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.login.copyright}</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

function HighlightCard({
  tone,
  icon,
  title,
  body,
}: {
  tone: "blue" | "emerald" | "gold";
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  const styles = {
    blue: {
      hover: "hover:border-[#2563EB]/40",
      iconWrap:
        "bg-gradient-to-br from-[#2563EB]/25 to-[#172554]/50 border-[#60A5FA]/30 text-[#60A5FA]",
    },
    emerald: {
      hover: "hover:border-[#10B981]/40",
      iconWrap:
        "bg-gradient-to-br from-[#10B981]/25 to-[#064E3B]/50 border-[#6EE7B7]/30 text-[#34D399]",
    },
    gold: {
      hover: "hover:border-[#F59E0B]/40",
      iconWrap:
        "bg-gradient-to-br from-[#F59E0B]/25 to-[#78350F]/50 border-[#FDE68A]/30 text-[#FDE68A]",
    },
  }[tone];

  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-2xl border border-slate-200/[0.08] bg-white/[0.035] p-4 backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.06]",
        styles.hover,
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl border",
          styles.iconWrap,
        )}
      >
        {icon}
      </div>
      <div>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{body}</p>
      </div>
    </div>
  );
}

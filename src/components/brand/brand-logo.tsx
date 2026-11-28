"use client";

import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  variant?: "icon" | "mark" | "wordmark";
  showTagline?: boolean;
  className?: string;
  iconClassName?: string;
  priority?: boolean;
  /** Admin navy sidebar: silver wordmark + muted tagline */
  tone?: "default" | "onDark";
};

export function BrandLogo({
  variant = "wordmark",
  showTagline = false,
  className,
  iconClassName,
  priority = false,
  tone = "default",
}: BrandLogoProps) {
  const { t } = useLanguage();
  const onDark = tone === "onDark";

  if (variant === "mark") {
    return (
      <div className={cn("relative w-full max-w-sm", className)}>
        <Image
          src="/brand/full-brand-mark.jpg"
          alt={`${t.appName} — ${t.login.tagline}`}
          width={640}
          height={480}
          className="h-auto w-full object-contain"
          priority={priority}
        />
      </div>
    );
  }

  if (variant === "icon") {
    return (
      <Image
        src="/brand/app-icon.jpg"
        alt={t.appName}
        width={48}
        height={48}
        className={cn("size-10 rounded-xl object-cover", iconClassName, className)}
        priority={priority}
      />
    );
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Image
        src="/brand/app-icon.jpg"
        alt=""
        width={44}
        height={44}
        className={cn(
          "size-10 shrink-0 rounded-xl object-cover shadow-[0_6px_14px_rgba(0,0,0,0.35)]",
          iconClassName,
        )}
        priority={priority}
        aria-hidden
      />
      <div className="min-w-0">
        <p
          dir="ltr"
          className={cn(
            "truncate text-[19px] font-extrabold leading-none tracking-tight",
            onDark
              ? "bg-gradient-to-b from-white via-[#E2E8F0] to-[#94A3B8] bg-clip-text text-transparent"
              : "text-[var(--erp-primary)]",
          )}
        >
          {t.appName}
        </p>
        {(showTagline || onDark) && (
          <p
            className={cn(
              "mt-1 line-clamp-2 text-[10px] leading-snug",
              onDark ? "text-slate-300/80" : "text-slate-500",
            )}
          >
            {t.login.tagline}
          </p>
        )}
      </div>
    </div>
  );
}

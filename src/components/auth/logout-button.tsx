"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    if (loading) return;
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void onLogout()}
      disabled={loading}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-200/15 dark:bg-[#0A1624] dark:text-slate-200 dark:hover:bg-[#162D47]",
        className,
      )}
    >
      {loading ? t.common.loading : t.common.logout}
    </button>
  );
}

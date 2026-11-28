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
  const [error, setError] = useState(false);

  async function onLogout() {
    if (loading) return;
    setLoading(true);
    setError(false);
    try {
      const supabase = createClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      router.replace("/login");
      router.refresh();
    } catch {
      setError(true);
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
      {loading ? t.common.loading : error ? t.common.logoutError : t.common.logout}
    </button>
  );
}

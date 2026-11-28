import type { SupabaseClient } from "@supabase/supabase-js";

/** Exact YYYY-MM-DD calendar date in Asia/Riyadh. */
export function formatRiyadhDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Prefer DB `current_sale_date()`; fall back to client Riyadh formatting. */
export async function fetchBusinessDate(
  supabase: Pick<SupabaseClient, "rpc">,
): Promise<string> {
  const { data, error } = await supabase.rpc("current_sale_date");
  if (error || data == null) return formatRiyadhDate();
  return String(data);
}

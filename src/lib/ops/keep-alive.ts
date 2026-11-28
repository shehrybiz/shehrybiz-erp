import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type KeepAliveResult = {
  status: "ok" | "error";
  detail: string;
};

/** Cheap service-role ping so Supabase Free Tier stays awake. */
export async function runKeepAliveJob(): Promise<KeepAliveResult> {
  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("institution_settings")
      .select("id")
      .limit(1)
      .maybeSingle();
    if (error) {
      return { status: "error", detail: `Keep-alive query failed: ${error.message}` };
    }
    return {
      status: "ok",
      detail: "Keep-alive ping succeeded (institution_settings).",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Keep-alive failed";
    return { status: "error", detail: message };
  }
}

export async function logAutomationRun(
  jobName: string,
  status: string,
  detail: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("system_automation_logs").insert({
      job_name: jobName,
      status,
      detail,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not write the automation log";
    return { ok: false, error: message };
  }
}

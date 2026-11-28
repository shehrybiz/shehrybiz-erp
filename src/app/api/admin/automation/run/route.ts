import { NextResponse } from "next/server";
import { isDriveConfigured, runDriveBackupJob } from "@/lib/ops/drive-backup";
import { runNightlyDigestJob } from "@/lib/ops/nightly-digest";
import { runSalarySlipEmailJob } from "@/lib/ops/salary-slip-email";
import { isSmtpConfigured } from "@/lib/ops/smtp";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type JobName = "monthly_drive_backup" | "salary_slip_email" | "nightly_digest";

const JOBS: JobName[] = [
  "monthly_drive_backup",
  "salary_slip_email",
  "nightly_digest",
];

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role, is_active, deleted_at")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin" || !profile.is_active || profile.deleted_at) {
    return null;
  }
  return user;
}

async function logRun(
  job: JobName,
  status: string,
  detail: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("system_automation_logs").insert({
      job_name: job,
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

function jobResponse(
  job: JobName,
  status: string,
  detail: string,
  logged: { ok: true } | { ok: false; error: string },
  extra?: Record<string, unknown>,
) {
  const failed = status === "error" || status === "failed";
  return NextResponse.json({
    ok: !failed,
    job,
    status,
    detail: logged.ok ? detail : `${detail} The run was not saved to the log.`,
    ...extra,
  }, { status: failed ? 500 : 200 });
}

/**
 * Admin ops jobs. salary_slip_email / nightly_digest use Gmail SMTP when set.
 * monthly_drive_backup uploads a JSON snapshot when Drive credentials are set.
 */
export async function POST(request: Request) {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { job?: string };
  try {
    body = (await request.json()) as { job?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const job = body.job as JobName | undefined;
  if (!job || !JOBS.includes(job)) {
    return NextResponse.json(
      { error: `Unknown job. Use one of: ${JOBS.join(", ")}` },
      { status: 400 },
    );
  }

  if (job === "salary_slip_email") {
    const result = await runSalarySlipEmailJob();
    const logged = await logRun(job, result.status, result.detail);
    return jobResponse(job, result.status, result.detail, logged, { period: result.period });
  }

  if (job === "monthly_drive_backup") {
    const result = await runDriveBackupJob();
    const logged = await logRun(job, result.status, result.detail);
    return jobResponse(job, result.status, result.detail, logged);
  }

  const result = await runNightlyDigestJob();
  const logged = await logRun(job, result.status, result.detail);
  return jobResponse(job, result.status, result.detail, logged);
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const smtpReady = isSmtpConfigured();
  return NextResponse.json({
    jobs: JOBS.map((name) => {
      if (name === "salary_slip_email") {
        return {
          name,
          enabled: smtpReady,
          note: smtpReady
            ? "Emails previous-month salary slips via Gmail SMTP."
            : "Set GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD to enable.",
        };
      }
      if (name === "monthly_drive_backup") {
        const driveReady = isDriveConfigured();
        return {
          name,
          enabled: driveReady,
          note: driveReady
            ? "Uploads a JSON snapshot of business tables to the Google Drive Backups folder."
            : "Set GOOGLE_DRIVE_FOLDER_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.",
        };
      }
      return {
        name,
        enabled: smtpReady,
        note: smtpReady
          ? "Emails today’s admin digest (sales, expenses, credit, approvals, expiry) via Gmail SMTP."
          : "Set GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD to enable.",
      };
    }),
  });
}

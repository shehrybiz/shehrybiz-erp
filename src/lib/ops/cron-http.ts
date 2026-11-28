import "server-only";

import { NextResponse } from "next/server";
import {
  authorizeCronRequest,
  cronSecret,
  CRON_JOBS,
  resolveCronJob,
  runCronJob,
  type CronJobName,
} from "@/lib/ops/run-job";

/**
 * Shared handler for unattended ops:
 * - POST/GET `/api/admin/automation/cron`
 * - POST/GET `/api/cron/ops` (Vercel Cron path)
 *
 * Auth: Authorization Bearer / x-cron-secret / ?secret=
 * Secret: AUTOMATION_CRON_SECRET or CRON_SECRET
 * Job: keep_alive | schedule | monthly_drive_backup | salary_slip_email | nightly_digest
 */
export async function handleCronOpsRequest(request: Request): Promise<NextResponse> {
  if (!cronSecret()) {
    return NextResponse.json(
      {
        error:
          "Cron secret is not configured. Set AUTOMATION_CRON_SECRET (or CRON_SECRET for Vercel).",
      },
      { status: 503 },
    );
  }

  if (!authorizeCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let bodyJob: string | null = null;
  if (request.method === "POST") {
    try {
      const body = (await request.json()) as { job?: string };
      bodyJob = body.job ?? null;
    } catch {
      bodyJob = null;
    }
  }

  if (
    bodyJob &&
    !CRON_JOBS.includes(bodyJob as CronJobName) &&
    !new URL(request.url).searchParams.get("job")
  ) {
    return NextResponse.json(
      { error: `Unknown job. Use one of: ${CRON_JOBS.join(", ")}` },
      { status: 400 },
    );
  }

  const requested = resolveCronJob(request, bodyJob);
  const result = await runCronJob(requested);
  const statusCode = result.status === "error" || result.status === "failed" ? 500 : 200;

  return NextResponse.json(
    {
      ok: result.status === "ok" || result.status === "partial" || result.status === "skipped",
      job: result.job,
      status: result.status,
      detail: result.logged
        ? result.detail
        : `${result.detail} The run was not saved to the log${result.logError ? `: ${result.logError}` : "."}`,
      ...result.extra,
    },
    { status: statusCode },
  );
}

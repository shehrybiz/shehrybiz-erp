import "server-only";

import { runDriveBackupJob } from "@/lib/ops/drive-backup";
import { logAutomationRun, runKeepAliveJob } from "@/lib/ops/keep-alive";
import { runNightlyDigestJob } from "@/lib/ops/nightly-digest";
import { runSalarySlipEmailJob } from "@/lib/ops/salary-slip-email";
import { runScheduleDispatcher } from "@/lib/ops/schedule-dispatcher";

export type CronJobName =
  | "keep_alive"
  | "schedule"
  | "monthly_drive_backup"
  | "salary_slip_email"
  | "nightly_digest";

export const CRON_JOBS: CronJobName[] = [
  "keep_alive",
  "schedule",
  "monthly_drive_backup",
  "salary_slip_email",
  "nightly_digest",
];

export type RunJobResult = {
  job: CronJobName;
  status: string;
  detail: string;
  logged: boolean;
  logError?: string;
  extra?: Record<string, unknown>;
};

export async function runCronJob(job: CronJobName): Promise<RunJobResult> {
  if (job === "schedule") {
    return runScheduleDispatcher();
  }

  if (job === "keep_alive") {
    const result = await runKeepAliveJob();
    const logged = await logAutomationRun(job, result.status, result.detail);
    return {
      job,
      status: result.status,
      detail: result.detail,
      logged: logged.ok,
      logError: logged.ok ? undefined : logged.error,
    };
  }

  if (job === "salary_slip_email") {
    const result = await runSalarySlipEmailJob();
    const logged = await logAutomationRun(job, result.status, result.detail);
    return {
      job,
      status: result.status,
      detail: result.detail,
      logged: logged.ok,
      logError: logged.ok ? undefined : logged.error,
      extra: { period: result.period },
    };
  }

  if (job === "monthly_drive_backup") {
    const result = await runDriveBackupJob();
    const logged = await logAutomationRun(job, result.status, result.detail);
    return {
      job,
      status: result.status,
      detail: result.detail,
      logged: logged.ok,
      logError: logged.ok ? undefined : logged.error,
    };
  }

  const result = await runNightlyDigestJob();
  const logged = await logAutomationRun(job, result.status, result.detail);
  return {
    job,
    status: result.status,
    detail: result.detail,
    logged: logged.ok,
    logError: logged.ok ? undefined : logged.error,
  };
}

/** Plan name first; `CRON_SECRET` kept for Vercel Cron compatibility. */
export function cronSecret(): string | null {
  return (
    process.env.AUTOMATION_CRON_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    null
  );
}

export function authorizeCronRequest(request: Request): boolean {
  const secret = cronSecret();
  if (!secret) return false;

  const headerSecret = request.headers.get("x-cron-secret")?.trim();
  if (headerSecret && headerSecret === secret) return true;

  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    if (token === secret) return true;
  }

  try {
    const url = new URL(request.url);
    const querySecret = url.searchParams.get("secret")?.trim();
    if (querySecret && querySecret === secret) return true;
  } catch {
    /* ignore */
  }

  return false;
}

export function resolveCronJob(request: Request, bodyJob?: string | null): CronJobName {
  try {
    const url = new URL(request.url);
    const fromQuery = url.searchParams.get("job")?.trim();
    if (fromQuery) {
      if (CRON_JOBS.includes(fromQuery as CronJobName)) {
        return fromQuery as CronJobName;
      }
      throw new Error(`Unknown cron job: ${fromQuery}`);
    }
  } catch {
    throw new Error("Invalid cron request URL");
  }
  if (bodyJob && CRON_JOBS.includes(bodyJob as CronJobName)) {
    return bodyJob as CronJobName;
  }
  if (bodyJob) throw new Error(`Unknown cron job: ${bodyJob}`);
  return "keep_alive";
}

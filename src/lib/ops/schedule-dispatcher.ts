import "server-only";

import { runDriveBackupJob } from "@/lib/ops/drive-backup";
import { logAutomationRun } from "@/lib/ops/keep-alive";
import { runNightlyDigestJob } from "@/lib/ops/nightly-digest";
import { runSalarySlipEmailJob } from "@/lib/ops/salary-slip-email";
import { formatRiyadhDate } from "@/lib/riyadh-date";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CronJobName, RunJobResult } from "./run-job";

/** `skipped` is NOT idempotent — missing env should retry next hour. */
const IDEMPOTENT_STATUSES = new Set(["ok", "partial"]);

type ScheduledChild = "nightly_digest" | "monthly_drive_backup" | "salary_slip_email";

export type RiyadhClock = {
  date: string;
  day: number;
  hour: number;
};

/** Asia/Riyadh calendar date, day-of-month, and hour (0–23). */
export function riyadhClock(now = new Date()): RiyadhClock {
  const date = formatRiyadhDate(now);
  const hourText = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const hour = Number(hourText);
  const day = Number(date.slice(8, 10));
  return {
    date,
    day: Number.isFinite(day) ? day : 1,
    hour: Number.isFinite(hour) ? hour : 0,
  };
}

function riyadhDayUtcBounds(riyadhDate: string): { startIso: string; endIso: string } {
  const start = new Date(`${riyadhDate}T00:00:00+03:00`);
  const end = new Date(start.getTime() + 86_400_000);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

/** True if job already logged ok/partial on this Riyadh calendar day. */
export async function alreadyRanToday(
  jobName: string,
  riyadhDate: string,
): Promise<boolean> {
  const { startIso, endIso } = riyadhDayUtcBounds(riyadhDate);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("system_automation_logs")
    .select("id, status")
    .eq("job_name", jobName)
    .gte("ran_at", startIso)
    .lt("ran_at", endIso)
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []).some((row) => IDEMPOTENT_STATUSES.has(String(row.status)));
}

/** Jobs due in this Riyadh hour (BLUEPRINT-aligned windows). */
export function jobsDueAt(clock: RiyadhClock): ScheduledChild[] {
  const due: ScheduledChild[] = [];
  if (clock.hour === 23) due.push("nightly_digest");
  if (clock.day === 1 && clock.hour === 2) due.push("monthly_drive_backup");
  if (clock.day === 5 && clock.hour === 9) due.push("salary_slip_email");
  return due;
}

async function runChild(job: ScheduledChild): Promise<RunJobResult> {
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

/**
 * Hourly dispatcher: run due child jobs once per Riyadh day.
 * Does not write a parent `schedule` log when nothing is due.
 */
export async function runScheduleDispatcher(
  now = new Date(),
): Promise<RunJobResult> {
  const clock = riyadhClock(now);
  const due = jobsDueAt(clock);
  const job: CronJobName = "schedule";

  if (due.length === 0) {
    return {
      job,
      status: "ok",
      detail: `No scheduled jobs due (Riyadh ${clock.date} ${String(clock.hour).padStart(2, "0")}:00).`,
      logged: true,
    };
  }

  const parts: string[] = [];
  const childResults: RunJobResult[] = [];
  let idempotencyFailed = false;

  for (const child of due) {
    try {
      if (await alreadyRanToday(child, clock.date)) {
        parts.push(`${child}: already ran today`);
        continue;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "idempotency check failed";
      parts.push(`${child}: idempotency error (${message})`);
      idempotencyFailed = true;
      continue;
    }

    const result = await runChild(child);
    childResults.push(result);
    parts.push(`${child}: ${result.status}`);
  }

  if (childResults.length === 0) {
    return {
      job,
      status: idempotencyFailed ? "failed" : "ok",
      detail: `Schedule ${clock.date} ${String(clock.hour).padStart(2, "0")}:00 — ${parts.join("; ")}.`,
      logged: true,
    };
  }

  const anyFailed = childResults.some(
    (row) => row.status === "failed" || row.status === "error",
  );
  const anyPartial = childResults.some((row) => row.status === "partial");
  const allSkipped = childResults.every((row) => row.status === "skipped");

  let status = "ok";
  if (anyFailed) status = "failed";
  else if (idempotencyFailed) status = "partial";
  else if (anyPartial) status = "partial";
  else if (allSkipped) status = "skipped";

  return {
    job,
    status,
    detail: `Schedule ${clock.date} ${String(clock.hour).padStart(2, "0")}:00 — ${parts.join("; ")}.`,
    logged: true,
    extra: { children: childResults.map((row) => ({ job: row.job, status: row.status })) },
  };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { listAutomationLogs } from "./governance-api";
import type { SystemAutomationLog } from "./types";

type JobMeta = {
  name: string;
  enabled: boolean;
  note: string;
};

export function AutomationScaffoldPanel() {
  const { t } = useLanguage();
  const [automation, setAutomation] = useState<SystemAutomationLog[]>([]);
  const [jobs, setJobs] = useState<JobMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [logs, statusRes] = await Promise.all([
        listAutomationLogs(),
        fetch("/api/admin/automation/run"),
      ]);
      setAutomation(logs);
      if (!statusRes.ok) throw new Error("Could not load automation settings");
      const body = (await statusRes.json()) as { jobs?: JobMeta[] };
      setJobs(body.jobs ?? []);
    } catch {
      setError(t.settings.automationLoadError);
    } finally {
      setLoading(false);
    }
  }, [t.settings.automationLoadError]);

  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (!cancelled) void load();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [load]);

  const labels: Record<string, string> = {
    monthly_drive_backup: t.settings.jobBackup,
    salary_slip_email: t.settings.jobSalaryEmail,
    nightly_digest: t.settings.jobDigest,
  };

  const jobList =
    jobs.length > 0
      ? jobs
      : (
          [
            ["monthly_drive_backup", false],
            ["salary_slip_email", false],
            ["nightly_digest", false],
          ] as const
        ).map(([name, enabled]) => ({ name, enabled, note: "" }));

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t.settings.tabAutomation}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.settings.automationHint}</p>
      </div>
      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}
      {message ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {jobList.map((job) => {
          const enabled = job.enabled;
          const label = labels[job.name] ?? job.name;
          return (
            <button
              key={job.name}
              type="button"
              title={job.note || undefined}
              disabled={!enabled || busyId === job.name}
              onClick={() => {
                void (async () => {
                  setBusyId(job.name);
                  setMessage(null);
                  setError(null);
                  try {
                    const response = await fetch("/api/admin/automation/run", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ job: job.name }),
                    });
                    const body = (await response.json()) as {
                      error?: string;
                      detail?: string;
                      status?: string;
                    };
                    if (!response.ok) throw new Error(body.error || "failed");
                    const prefix = body.status ? `[${body.status}] ` : "";
                    setMessage(`${prefix}${body.detail || t.settings.automationRan}`);
                    await load();
                  } catch {
                    setError(t.settings.automationRunError);
                  } finally {
                    setBusyId(null);
                  }
                })();
              }}
              className="min-h-11 rounded-xl border border-[var(--erp-border)] bg-white px-4 text-sm font-semibold text-slate-800 disabled:opacity-60"
            >
              {busyId === job.name ? t.common.loading : label}
            </button>
          );
        })}
      </div>
      {!loading && jobList.some((job) => !job.enabled && job.note) ? (
        <ul className="space-y-1 text-sm text-slate-500">
          {jobList
            .filter((job) => !job.enabled && job.note)
            .map((job) => (
              <li key={`${job.name}-note`}>
                <span className="font-medium text-slate-700">
                  {labels[job.name] ?? job.name}:
                </span>{" "}
                {job.note}
              </li>
            ))}
        </ul>
      ) : null}
      {loading ? <p className="text-sm text-slate-500">{t.common.loading}</p> : null}
      {!loading && automation.length === 0 ? (
        <p className="rounded-xl border border-[var(--erp-border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          {t.settings.automationEmpty}
        </p>
      ) : null}
      {!loading && automation.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-[var(--erp-border)] bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-start text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t.settings.auditWhen}</th>
                <th className="px-4 py-3">{t.settings.automationJob}</th>
                <th className="px-4 py-3">{t.settings.automationStatus}</th>
                <th className="px-4 py-3">{t.settings.automationDetail}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {automation.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 tabular-nums text-slate-600" dir="ltr">
                    {row.ran_at.replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-4 py-3 font-semibold">{row.job_name}</td>
                  <td className="px-4 py-3">{row.status}</td>
                  <td className="px-4 py-3 text-slate-500">{row.detail ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

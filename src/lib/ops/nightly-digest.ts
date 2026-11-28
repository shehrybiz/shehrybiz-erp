import "server-only";

import { buildWhatsAppDigest } from "@/features/dashboard/calc";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadDigestSummary } from "./digest-summary";
import { isSmtpConfigured, sendMail } from "./smtp";

export type NightlyDigestResult = {
  status: "skipped" | "ok" | "failed";
  detail: string;
};

const DIGEST_LABELS = {
  title: "ShehryBiz daily digest",
  today: "Today",
  period: "Period",
  gross: "Gross sales",
  net: "Net sales",
  expenses: "Expenses",
  bills: "Bills",
  creditUnpaid: "Credit unpaid",
  pending: "Pending approvals",
  expiryRed: "Expiry red",
  expiryOrange: "Expiry orange",
} as const;

function smtpFallbackRecipient(): string | null {
  return (
    process.env.GMAIL_SMTP_FROM?.trim() ||
    process.env.GMAIL_SMTP_USER?.trim() ||
    null
  );
}

async function resolveRecipient(): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("institution_settings")
      .select("email")
      .limit(1)
      .maybeSingle();
    const institutionEmail = data?.email?.trim();
    if (institutionEmail) return institutionEmail;
  } catch {
    /* fall through to SMTP from */
  }
  return smtpFallbackRecipient();
}

export async function runNightlyDigestJob(): Promise<NightlyDigestResult> {
  if (!isSmtpConfigured()) {
    return {
      status: "skipped",
      detail:
        "SMTP not configured (set GMAIL_SMTP_USER + GMAIL_SMTP_APP_PASSWORD). Digest not emailed.",
    };
  }

  const to = await resolveRecipient();
  if (!to) {
    return {
      status: "skipped",
      detail:
        "No digest recipient. Set institution_settings.email or GMAIL_SMTP_FROM / GMAIL_SMTP_USER.",
    };
  }

  try {
    const summary = await loadDigestSummary();
    const text = buildWhatsAppDigest(summary, DIGEST_LABELS);
    const subject = `ShehryBiz daily digest — ${summary.today}`;

    await sendMail({ to, subject, text });

    return {
      status: "ok",
      detail: `Digest for ${summary.today} emailed to ${to}. Pending ${summary.people.pendingApprovals}; expiry red ${summary.expiry.red} / orange ${summary.expiry.orange}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "digest failed";
    return {
      status: "failed",
      detail: `Could not send nightly digest: ${message}`,
    };
  }
}

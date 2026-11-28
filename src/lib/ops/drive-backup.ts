import "server-only";

import { createSign } from "node:crypto";
import { formatRiyadhDate } from "@/lib/riyadh-date";
import { createAdminClient } from "@/lib/supabase/admin";

const TABLES = [
  "institution_settings",
  "id_card_templates",
  "label_print_settings",
  "stores",
  "user_profiles",
  "employees",
  "employee_salaries",
  "employee_advances",
  "employee_transfers",
  "monthly_payrolls",
  "salary_notification_logs",
  "vehicles",
  "sales_payment_methods",
  "daily_sales",
  "daily_sale_breakdowns",
  "cash_handovers",
  "tax_companies",
  "bills",
  "expenses",
  "stakeholders",
  "stakeholder_transactions",
  "audit_logs",
  "system_automation_logs",
] as const;

const PAGE_SIZE = 1000;
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";
const DRIVE_API = "https://www.googleapis.com/drive/v3";

export type DriveBackupResult = {
  status: "skipped" | "ok" | "failed";
  detail: string;
};

export function isDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim(),
  );
}

function riyadhParts(): { date: string; year: string; month: string } {
  const date = formatRiyadhDate();
  const [year = "0000", month = "01"] = date.split("-");
  return { date, year, month };
}

function privateKey(): string {
  let key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY!.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}

async function fetchTable(table: (typeof TABLES)[number]): Promise<Record<string, unknown>[]> {
  const admin = createAdminClient();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from(table)
      .select("*")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    const page = (data ?? []) as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

async function driveAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!.trim();
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: email,
      scope: DRIVE_SCOPE,
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  ).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  signer.end();
  const assertion = `${header}.${claim}.${signer.sign(privateKey(), "base64url")}`;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const body = (await response.json()) as { access_token?: string; error?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(body.error || "Drive token request failed");
  }
  return body.access_token;
}

async function driveJson<T>(
  token: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${DRIVE_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => null)) as
    | (T & { error?: { message?: string } })
    | null;
  if (!response.ok) {
    throw new Error(body?.error?.message || `Drive API ${response.status}`);
  }
  return body as T;
}

/** Find or create `Backups/YYYY` under the configured parent folder. */
async function ensureYearFolder(token: string, year: string): Promise<string> {
  const parentId = process.env.GOOGLE_DRIVE_FOLDER_ID!.trim();
  const q = [
    `name='${year}'`,
    `'${parentId}' in parents`,
    "mimeType='application/vnd.google-apps.folder'",
    "trashed=false",
  ].join(" and ");
  const listed = await driveJson<{ files?: { id: string }[] }>(
    token,
    `/files?q=${encodeURIComponent(q)}&spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=files(id)`,
  );
  const existing = listed.files?.[0]?.id;
  if (existing) return existing;

  const created = await driveJson<{ id: string }>(token, "/files?supportsAllDrives=true", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: year,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    }),
  });
  if (!created.id) throw new Error("Could not create year folder on Drive");
  return created.id;
}

async function uploadJson(
  filename: string,
  content: string,
  token: string,
  parentFolderId: string,
): Promise<{ id: string; name: string }> {
  const boundary = "shehrybiz-backup";
  const metadata = JSON.stringify({
    name: filename,
    parents: [parentFolderId],
    mimeType: "application/json",
  });
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    content,
    `--${boundary}--`,
    "",
  ].join("\r\n");

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  const payload = (await response.json().catch(() => null)) as {
    id?: string;
    name?: string;
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.id) {
    throw new Error(payload?.error?.message || "Drive upload failed");
  }
  return { id: payload.id, name: payload.name ?? filename };
}

export async function runDriveBackupJob(): Promise<DriveBackupResult> {
  if (!isDriveConfigured()) {
    return {
      status: "skipped",
      detail:
        "Drive backup skipped. Set GOOGLE_DRIVE_FOLDER_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, then share the Backups folder with that service account.",
    };
  }

  try {
    const { date, year, month } = riyadhParts();
    const tables: Record<string, Record<string, unknown>[]> = {};
    let rowCount = 0;
    for (const table of TABLES) {
      const rows = await fetchTable(table);
      tables[table] = rows;
      rowCount += rows.length;
    }
    const filename = `shehrybiz-backup-${date}.json`;
    const content = JSON.stringify({
      app: "ShehryBiz",
      exported_at: new Date().toISOString(),
      riyadh_date: date,
      period: `${year}-${month}`,
      tables,
    });
    const token = await driveAccessToken();
    const yearFolderId = await ensureYearFolder(token, year);
    const uploaded = await uploadJson(filename, content, token, yearFolderId);
    return {
      status: "ok",
      detail: `Uploaded ${uploaded.name} (${rowCount} rows) to Backups/${year}/ — file id ${uploaded.id}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Drive backup failed";
    return { status: "failed", detail: message.slice(0, 500) };
  }
}

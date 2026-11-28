import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getR2Bucket, getR2Client } from "@/lib/r2/client";
import { createClient } from "@/lib/supabase/server";

const MAX_PAGES = 20;

function r2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim(),
  );
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role, is_active, deleted_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin" || !profile.is_active || profile.deleted_at) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { supabase };
}

async function databaseBytes(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<number | null> {
  const { data, error } = await supabase.rpc("admin_database_bytes");
  if (error || data === null || data === undefined) return null;
  const bytes = Number(data);
  return Number.isFinite(bytes) ? bytes : null;
}

async function r2Usage(): Promise<{ bytes: number; minimum: boolean } | null> {
  if (!r2Configured()) return null;
  try {
    const client = getR2Client();
    const bucket = getR2Bucket();
    let bytes = 0;
    let token: string | undefined;
    let pages = 0;
    let minimum = false;

    while (pages < MAX_PAGES) {
      const page = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          ContinuationToken: token,
          MaxKeys: 1000,
        }),
      );
      for (const object of page.Contents ?? []) {
        bytes += object.Size ?? 0;
      }
      pages += 1;
      if (!page.IsTruncated) {
        minimum = false;
        break;
      }
      token = page.NextContinuationToken;
      minimum = true;
      if (!token) break;
    }

    return { bytes, minimum };
  } catch {
    return null;
  }
}

export async function GET() {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;

  const [database, files] = await Promise.all([
    databaseBytes(gate.supabase),
    r2Usage(),
  ]);

  return NextResponse.json({
    databaseBytes: database,
    databaseLimitBytes: 500 * 1024 * 1024,
    filesBytes: files?.bytes ?? null,
    filesMinimum: files?.minimum ?? false,
    filesLimitBytes: 10 * 1024 * 1024 * 1024,
  });
}

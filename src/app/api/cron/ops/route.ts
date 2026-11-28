import { handleCronOpsRequest } from "@/lib/ops/cron-http";

/**
 * Vercel Cron entry (also accepts host crontab).
 * Prefer `/api/admin/automation/cron` for docs; both share the same handler.
 */
export async function GET(request: Request) {
  return handleCronOpsRequest(request);
}

export async function POST(request: Request) {
  return handleCronOpsRequest(request);
}

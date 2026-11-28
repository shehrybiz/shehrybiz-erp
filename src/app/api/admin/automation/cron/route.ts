import { handleCronOpsRequest } from "@/lib/ops/cron-http";

/** Unattended ops — secret auth (see `src/lib/ops/README.md`). */
export async function GET(request: Request) {
  return handleCronOpsRequest(request);
}

export async function POST(request: Request) {
  return handleCronOpsRequest(request);
}

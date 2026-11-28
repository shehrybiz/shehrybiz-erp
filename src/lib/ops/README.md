# Ops automation

## Production ops (go-live checklist)

1. **Env on the host** (Vercel / Cloudflare / `.env` — see `.env.local.example`):
   - Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - R2: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`
   - Gmail SMTP: `GMAIL_SMTP_USER`, `GMAIL_SMTP_APP_PASSWORD`, optional `GMAIL_SMTP_FROM`
   - Drive: `GOOGLE_DRIVE_FOLDER_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (share Backups folder with the service account)
   - Cron: `AUTOMATION_CRON_SECRET` and/or `CRON_SECRET`
2. **Schedules**: confirm `vercel.json` crons (`keep_alive` + hourly `schedule`) or equivalent host crontab hitting `/api/cron/ops` / `/api/admin/automation/cron`.
3. **Institution**: set `institution_settings.email` (Settings → Institution) so the nightly digest has a recipient.
4. **Smoke** (as admin):
   - Settings → Automation → run salary slips / digest / backup (expect `ok`, `partial`, or clear `skipped` if env missing)
   - After first cron: Settings → Health shows last keep-alive; Automation logs list the run
5. **DB backup ping**: migration `009_keep_alive_cron` schedules a twice-weekly `pg_cron` insert (Sun/Wed 08:00 KSA) as a Free Tier anti-pause alongside HTTP keep-alive.

## Manual (admin session)

Jobs via `POST /api/admin/automation/run` (admin-only):

| Job | Delivery |
|-----|----------|
| `salary_slip_email` | Gmail SMTP — previous-month salary slip PDFs to employees with email |
| `monthly_drive_backup` | Google Drive JSON snapshot when Drive service-account env is set |
| `nightly_digest` | Gmail SMTP — today’s admin summary (sales, expenses, credit, approvals, red/orange expiry) |

## Unattended cron

Endpoints (same handler):

- `POST` / `GET` `/api/admin/automation/cron` (documented entry)
- `POST` / `GET` `/api/cron/ops` (Vercel Cron paths in `vercel.json`)

Env: `AUTOMATION_CRON_SECRET` (preferred) or `CRON_SECRET` (Vercel-friendly).

Auth (any one):

- `Authorization: Bearer <secret>`
- `x-cron-secret: <secret>`
- `?secret=<secret>` (simple external pingers)

### Hobby 2-cron design (`vercel.json`)

Vercel Hobby allows **2** cron entries. This project uses:

| Path | Schedule (UTC) | Purpose |
|------|----------------|---------|
| `/api/cron/ops?job=keep_alive` | `0 4 * * 0,3` | Sun & Wed ~07:00 KSA keep-alive ping |
| `/api/cron/ops?job=schedule` | `0 * * * *` | Hourly Riyadh-aware dispatcher |

The **`schedule`** dispatcher (Asia/Riyadh):

| Window | Job |
|--------|-----|
| Hour `23` daily | `nightly_digest` |
| Day `1`, hour `2` | `monthly_drive_backup` |
| Day `5`, hour `9` | `salary_slip_email` |

Same-day idempotency: if `system_automation_logs` already has `ok` / `partial` for that job on the Riyadh calendar day, the child is not re-run. A `skipped` result (missing SMTP/Drive env) does **not** count as idempotent — the dispatcher will retry on later hours. Hours with nothing due return `ok` without writing a parent spam log.

Direct `?job=nightly_digest|monthly_drive_backup|salary_slip_email|keep_alive` still works for manual/external triggers.

```bash
curl -sS -X POST -H "Authorization: Bearer $AUTOMATION_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"job":"schedule"}' \
  "https://YOUR_HOST/api/admin/automation/cron"
```

Without SMTP or Drive env, those jobs still run but log `skipped` (no fake success).

## Salary slip email

1. Set env (see `.env.local.example`):
   - `GMAIL_SMTP_USER` — Workspace mailbox (e.g. `payroll@…`)
   - `GMAIL_SMTP_APP_PASSWORD` — App Password
   - optional `GMAIL_SMTP_FROM`
2. Save payroll for the previous Riyadh calendar month under Employees → Payroll.
3. Settings → Automation → **Send salary slips**, or cron `?job=salary_slip_email`.

## Nightly admin digest

1. Same SMTP env as salary slips.
2. Recipient: `institution_settings.email`, else `GMAIL_SMTP_FROM` / `GMAIL_SMTP_USER`.
3. Settings → Automation → **Send nightly digest**, or wait for the hourly `schedule` at 23:00 KSA.

## Google Drive backup

1. Create a Google Cloud service account and enable the Drive API.
2. Share the Drive folder `ERP_Storage/Backups` with that service account (Editor).
3. Set env (see `.env.local.example`):
   - `GOOGLE_DRIVE_FOLDER_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` — PEM with `\n` escapes on one line
4. Settings → Automation → **Run monthly backup**, or wait for `schedule` on day 1 at 02:00 KSA.

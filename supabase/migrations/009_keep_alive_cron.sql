-- Twice-weekly database ping so the free Supabase project stays active.
-- 08:00 Asia/Riyadh (UTC+3) on Sunday and Wednesday.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

DO $$
DECLARE
  existing bigint;
BEGIN
  SELECT jobid INTO existing
  FROM cron.job
  WHERE jobname = 'shehrybiz-keep-alive';
  IF existing IS NOT NULL THEN
    PERFORM cron.unschedule(existing);
  END IF;
END $$;

SELECT cron.schedule(
  'shehrybiz-keep-alive',
  '0 5 * * 0,3',
  $$INSERT INTO public.system_automation_logs (job_name, status, detail)
    VALUES ('keep_alive', 'ok', 'Scheduled database ping.')$$
);

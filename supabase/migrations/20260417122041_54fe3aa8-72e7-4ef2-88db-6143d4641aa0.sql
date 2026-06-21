
-- Enable pg_cron for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Cleanup function: delete appointments older than 30 days
CREATE OR REPLACE FUNCTION public.cleanup_old_appointments()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.appointments
  WHERE date < (CURRENT_DATE - INTERVAL '30 days');
$$;

-- Remove existing schedule if any, then schedule fresh
DO $$
BEGIN
  PERFORM cron.unschedule('cleanup-old-appointments-daily')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-old-appointments-daily');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'cleanup-old-appointments-daily',
  '0 3 * * *',
  $$ SELECT public.cleanup_old_appointments(); $$
);

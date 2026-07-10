-- Schedules the daily retention-deletion job for trip audio recordings
-- (delete-expired-trip-recordings Edge Function). No pg_cron/pg_net
-- precedent existed anywhere in this project before this migration.
--
-- The cron job authenticates its HTTP call to the Edge Function with a
-- dedicated CRON_INVOCATION_SECRET (set as an Edge Function secret via
-- `supabase secrets set`), not the platform's SUPABASE_SERVICE_ROLE_KEY -
-- that key rotates outside this project's control (confirmed live: it had
-- silently rotated relative to this repo's .env, which is why the first
-- version of this job authenticated against a stale value and failed with
-- 401 until switched to a secret this migration fully controls), and a
-- narrow "is this really our cron job" check doesn't need an all-powerful
-- key anyway. The secret value is deliberately NOT embedded in this file -
-- a version-controlled migration is the wrong place for a live secret. It's
-- stored via Supabase Vault instead (a one-time runtime `vault.create_secret`
-- call, done outside of migration history, under the name
-- 'trip_recording_cron_invocation_secret') and looked up by name here.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS supabase_vault;

-- Runs daily at 03:00 UTC. delete-expired-trip-recordings processes in
-- bounded batches (200 rows/run), so a large backlog is caught up over a
-- few days rather than timing out a single invocation.
SELECT cron.schedule(
  'delete-expired-trip-recordings-daily',
  '0 3 * * *',
  $$
  SELECT net.http_post(
    url := 'https://lqzvjqrbvgyjhwvqupfx.supabase.co/functions/v1/delete-expired-trip-recordings',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets
        WHERE name = 'trip_recording_cron_invocation_secret'
      )
    ),
    body := '{}'::jsonb
  );
  $$
);

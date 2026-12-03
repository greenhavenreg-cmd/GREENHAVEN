-- PROPOSAL ONLY — RUN566 remote notification push scheduler.
-- DO NOT EXECUTE until the Edge Function is deployed, its secrets are verified,
-- the notification-push schema proposal is approved/applied, and an operator approves scheduling.
--
-- Prerequisites (enable from Supabase Dashboard / Extensions): pg_cron, pg_net, Vault.
-- Create these Vault secrets out-of-band; never put their values in this file or source control:
--   gh_notification_push_project_url
--   gh_notification_push_service_role_key
--   gh_notification_push_worker_secret
--
-- Supabase documents pg_cron + pg_net invocation of Edge Functions and recommends
-- Vault for the project URL and secret key. pg_net queues decrypted request headers
-- until transmission; restrict database roles that can inspect net.http_request_queue.

DO $$
DECLARE
  v_job_id bigint;
BEGIN
  SELECT jobid INTO v_job_id
  FROM cron.job
  WHERE jobname = 'gh-notification-push-outbox'
  LIMIT 1;

  IF v_job_id IS NOT NULL THEN
    PERFORM cron.unschedule(v_job_id);
  END IF;

  PERFORM cron.schedule(
    'gh-notification-push-outbox',
    '* * * * *',
    $job$
      SELECT net.http_post(
        url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gh_notification_push_project_url')
          || '/functions/v1/notification-push-worker',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gh_notification_push_service_role_key'),
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'gh_notification_push_worker_secret')
        ),
        body := '{"limit":20}'::jsonb,
        timeout_milliseconds := 120000
      );
    $job$
  );
END;
$$;

-- Rollback (operator-run only):
-- SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname='gh-notification-push-outbox';

-- Concurrent duplicate producer calls: all sessions must receive the same event id.
INSERT INTO run655_test.enqueue_results(run_id, worker_id, event_id)
VALUES (
  :'run_id'::uuid,
  :'client_id',
  public.gh_outbox_enqueue(
    'run655_test',
    'run655-concurrent-dedupe:' || :'run_id',
    'run655.concurrent.dedupe',
    jsonb_build_object('fixture', true, 'runId', :'run_id'),
    'run655-concurrent-dedupe:' || :'run_id',
    12
  )
);

-- The same 8-client race also exercises the consumer's durable notification RPC.
INSERT INTO run655_test.notification_results(run_id, worker_id, notification_id)
SELECT
  :'run_id'::uuid,
  :'client_id',
  public.gh_social_notification_create(
    'run655-concurrent-notify-user',
    'system:chat',
    'community_invite',
    'none',
    NULL,
    'Concurrent invitation fixture',
    'Concurrent dedupe fixture',
    'run655-concurrent-notify:' || :'run_id',
    jsonb_build_object('fixture',true,'runId',:'run_id')
  )->>'id';

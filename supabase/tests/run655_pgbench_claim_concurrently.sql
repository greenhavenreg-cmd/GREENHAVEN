-- pgbench script: run only against a disposable database after seeding via
-- scripts/test-run655-outbox-concurrency.sh. Each transaction atomically claims
-- a batch using SKIP LOCKED and records every lease under a unique event key.
INSERT INTO run655_test.claims(run_id, worker_id, event_id, lease_token)
SELECT :'run_id'::uuid, :'client_id', claimed.event_id, claimed.lease_token
FROM public.gh_outbox_claim(25, 900) AS claimed
ON CONFLICT (run_id, event_id) DO UPDATE
SET duplicate_count = run655_test.claims.duplicate_count + 1;

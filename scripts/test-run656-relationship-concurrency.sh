#!/usr/bin/env bash
set -euo pipefail
: "${RUN656_TEST_DATABASE_URL:?Set RUN656_TEST_DATABASE_URL to a disposable PostgreSQL database}"
[[ "${RUN656_DISPOSABLE_CONFIRM:-}" == "YES" ]] || { echo "Set RUN656_DISPOSABLE_CONFIRM=YES" >&2; exit 2; }
[[ "${RUN656_TEST_DISPOSABLE_DB:-}" == "YES" ]] || { echo "Set RUN656_TEST_DISPOSABLE_DB=YES" >&2; exit 2; }
command -v psql >/dev/null || { echo "psql is required" >&2; exit 2; }
command -v pgbench >/dev/null || { echo "pgbench is required" >&2; exit 2; }
root="$(cd "$(dirname "$0")/.." && pwd)"
psql "$RUN656_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
select public.gh_block_set('run656_fixture_user_a','run656_fixture_user_b',true);
select public.gh_block_set('run656_fixture_user_a','run656_fixture_user_b',false);
update public.ghc_connection_requests set status='cancelled',updated_at=now()
 where status='pending' and ((from_user_id='run656_fixture_user_a' and to_user_id='run656_fixture_user_b')
   or (from_user_id='run656_fixture_user_b' and to_user_id='run656_fixture_user_a'));
delete from public.ghc_connection_contexts where user_a='run656_fixture_user_a' and user_b='run656_fixture_user_b';
delete from public.ghc_match_signals where (from_user_id='run656_fixture_user_a' and to_user_id='run656_fixture_user_b')
   or (from_user_id='run656_fixture_user_b' and to_user_id='run656_fixture_user_a');
delete from public.gh_follows where (follower_id='run656_fixture_user_a' and following_id='run656_fixture_user_b')
   or (follower_id='run656_fixture_user_b' and following_id='run656_fixture_user_a');
select public.ghc_connection_request_upsert('run656_fixture_user_a','run656_fixture_user_b','["friendship"]'::jsonb,null,'discover');
SQL
pgbench -n -c 8 -j 4 -T 10 -f "$root/supabase/tests/run656_block_vs_accept.sql" "$RUN656_TEST_DATABASE_URL" > /tmp/run656-block-race.log 2>&1 &
pid_block=$!
pgbench -n -c 8 -j 4 -T 10 -f "$root/supabase/tests/run656_accept_race.sql" "$RUN656_TEST_DATABASE_URL" > /tmp/run656-accept-race.log 2>&1 &
pid_accept=$!
wait "$pid_block"
wait "$pid_accept"
psql "$RUN656_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
select public.gh_block_set('run656_fixture_user_a','run656_fixture_user_b',true);
do $$ begin
  if not exists (select 1 from public.ghc_user_blocks where blocker_id='run656_fixture_user_a' and blocked_id='run656_fixture_user_b') then raise exception 'RUN656_FINAL_BLOCK_MISSING'; end if;
  if exists (select 1 from public.ghc_connection_contexts where user_a='run656_fixture_user_a' and user_b='run656_fixture_user_b') then raise exception 'RUN656_BLOCK_ACCEPT_RACE_LEFT_CONNECTION_CONTEXT'; end if;
  if exists (select 1 from public.ghc_connection_requests where from_user_id='run656_fixture_user_a' and to_user_id='run656_fixture_user_b' and status='pending') then raise exception 'RUN656_BLOCK_ACCEPT_RACE_LEFT_PENDING_REQUEST'; end if;
end $$;
SQL
echo "RUN656 block/accept concurrency race: PASS"

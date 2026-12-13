-- pgbench transaction script for RUN656 pair-lock race testing.
-- Use only with RUN656_TEST_DATABASE_URL pointing at a disposable database.
SELECT public.gh_block_set('run656_fixture_user_a','run656_fixture_user_b',true);

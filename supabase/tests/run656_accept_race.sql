-- pgbench transaction script for RUN656 pair-lock race testing.
-- REQUEST_NOT_FOUND / RELATIONSHIP_BLOCKED after a competing block are expected.
DO $$
BEGIN
  PERFORM public.ghc_connection_request_accept('run656_fixture_user_b','run656_fixture_user_a');
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM NOT IN ('REQUEST_NOT_FOUND','RELATIONSHIP_BLOCKED') THEN RAISE; END IF;
END $$;

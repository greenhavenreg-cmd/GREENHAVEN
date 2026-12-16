-- Testnet-only repair: the messaging REST adapter performs an idempotent upsert
-- into gh_conversations using service_role. Keep client roles unprivileged.
GRANT INSERT, UPDATE ON TABLE public.gh_conversations TO service_role;

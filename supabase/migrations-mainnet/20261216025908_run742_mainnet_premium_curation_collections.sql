-- RUN742: restore Mainnet Premium Curation Collections storage only.
-- Mainnet-only, additive. No Testnet data, payment settings, membership or GHC
-- balances are copied or changed. Access remains server-role only.
CREATE TABLE IF NOT EXISTS public.premium_curation_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 240),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS premium_curation_collections_owner_updated_idx
  ON public.premium_curation_collections (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.premium_curation_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL
    REFERENCES public.premium_curation_collections(id) ON DELETE CASCADE,
  post_id text NOT NULL
    REFERENCES public.gh_posts(id) ON DELETE CASCADE
    CHECK (post_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  note text CHECK (note IS NULL OR char_length(note) <= 240),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT premium_curation_collection_items_collection_post_key
    UNIQUE (collection_id, post_id)
);

CREATE INDEX IF NOT EXISTS premium_curation_collection_items_collection_idx
  ON public.premium_curation_collection_items (collection_id, created_at DESC);

ALTER TABLE public.premium_curation_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.premium_curation_collection_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.premium_curation_collections,
  public.premium_curation_collection_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.premium_curation_collections,
  public.premium_curation_collection_items TO service_role;

COMMENT ON TABLE public.premium_curation_collections IS
  'Private owner-scoped Premium Curation Studio collections; server-managed only.';
COMMENT ON TABLE public.premium_curation_collection_items IS
  'Private Premium Curation Studio collection items; server-managed only.';

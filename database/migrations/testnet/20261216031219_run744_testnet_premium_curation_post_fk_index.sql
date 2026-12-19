-- RUN744: index the Premium Curation item post foreign key on Testnet.
CREATE INDEX IF NOT EXISTS idx_premium_curation_collection_items_post_id
  ON public.premium_curation_collection_items (post_id);

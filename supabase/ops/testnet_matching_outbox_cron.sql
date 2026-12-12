-- Testnet-only operational scheduler; this is not an application schema migration.
-- Requires pg_cron, pg_net, and the two named Supabase Vault secrets.
-- Vercel Preview protection remains enabled; requests use its automation bypass header.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'gh_testnet_matching_outbox_cron_secret') then
    raise exception 'Missing Vault secret gh_testnet_matching_outbox_cron_secret';
  end if;
  if not exists (select 1 from vault.secrets where name = 'gh_testnet_vercel_preview_bypass') then
    raise exception 'Missing Vault secret gh_testnet_vercel_preview_bypass';
  end if;
end
$$;

select cron.schedule(
  'gh-testnet-matching-outbox-worker',
  '*/5 * * * *',
  $job$
    select net.http_get(
      url := 'https://greenhaven-testnet-git-testnet-greenhavenreg-5659.vercel.app/api/internal/matching/outbox-worker',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || (
          select decrypted_secret from vault.decrypted_secrets
          where name = 'gh_testnet_matching_outbox_cron_secret' limit 1
        ),
        'x-vercel-protection-bypass', (
          select decrypted_secret from vault.decrypted_secrets
          where name = 'gh_testnet_vercel_preview_bypass' limit 1
        )
      ),
      timeout_milliseconds := 40000
    );
  $job$
);

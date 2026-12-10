-- RUN673 — applied to Mainnet zvxymzwahfafeuyxvpzz on 2026-12-10 (live version 20261210091758).
-- Two identical deny-all policies (USING false / WITH CHECK false, roles public, ALL) existed on
-- public.ghc_activity_emission_windows, producing 40 "multiple permissive policies" advisor warnings.
-- Keep the canonical source policy ghc_activity_windows_no_client; drop the live-only duplicate.
-- Client access remains denied; service_role bypasses RLS as before.
drop policy if exists ghc_activity_emission_windows_no_client on public.ghc_activity_emission_windows;

-- Record when someone agreed to the Terms, Privacy Policy and Community rules,
-- and which version they saw, so a later change can ask them again.
alter table public.profiles
  add column terms_accepted_at timestamptz,
  add column terms_version text check (terms_version is null or char_length(terms_version) <= 20);

grant update (terms_accepted_at, terms_version) on public.profiles to authenticated;

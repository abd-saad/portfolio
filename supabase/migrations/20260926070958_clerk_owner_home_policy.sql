-- The Clerk user ID is redacted because this repository is public. The real ID is in the
-- database's policies; replace user_REDACTED with it before replaying this file on a fresh database.
create policy "clerk_owner_manage_home_sections" on public.home_sections for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');

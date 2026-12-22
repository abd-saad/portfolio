-- The Clerk user ID is redacted because this repository is public. The real ID is in the
-- database's policies; replace user_REDACTED with it before replaying this file on a fresh database.
create policy "clerk_owner_manage_experiences" on public.experiences for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_skill_categories" on public.skill_categories for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_skills" on public.skills for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_certifications" on public.certifications for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_projects" on public.projects for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_social_links" on public.social_links for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_technologies" on public.technologies for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');

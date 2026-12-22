-- The Clerk user ID is redacted because this repository is public. The real ID is in the
-- database's policies; replace user_REDACTED with it before replaying this file on a fresh database.
create policy "clerk_owner_read_solutions" on public.solutions for select to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_solutions" on public.solutions for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_read_solution_sections" on public.solution_sections for select to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_solution_sections" on public.solution_sections for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_read_solution_technologies" on public.solution_technologies for select to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_solution_technologies" on public.solution_technologies for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_blog_categories" on public.blog_categories for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_read_blog_posts" on public.blog_posts for select to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_blog_posts" on public.blog_posts for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_read_blog_post_categories" on public.blog_post_categories for select to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED');
create policy "clerk_owner_manage_blog_post_categories" on public.blog_post_categories for all to authenticated using ((select auth.jwt()->>'sub') = 'user_REDACTED') with check ((select auth.jwt()->>'sub') = 'user_REDACTED');

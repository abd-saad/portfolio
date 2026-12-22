-- One policy per role and action on every content table.
--
-- Before this, a signed-in request that read a table was checked against two or
-- three policies: the public read policy, the owner's "manage" policy (written
-- FOR ALL, so it also covered reads) and, on the publishing tables, a separate
-- owner "read" policy. Postgres evaluates every one of them for each query.
--
-- Now the owner's access is split by action (insert, update, delete), and on
-- the publishing tables the public read policy also lets the owner read drafts.
-- Who can do what is unchanged: visitors read published content, the owner
-- reads and writes everything, nobody else can write.
--
-- The owner's Clerk user ID is read from the existing policy instead of being
-- written here, because this repository is public.
do $$
declare
  owner_id text;
  is_owner text;
  t text;
begin
  select substring(qual from '''(user_[A-Za-z0-9]+)''') into owner_id
  from pg_policies
  where schemaname = 'public'
    and tablename = 'home_sections'
    and policyname = 'clerk_owner_manage_home_sections';

  if owner_id is null then
    raise exception 'Policy clerk_owner_manage_home_sections was not found; cannot tell who the owner is';
  end if;

  -- "(select auth.jwt())" is evaluated once per query, not once per row.
  is_owner := format('((select auth.jwt()) ->> ''sub'') = %L', owner_id);

  foreach t in array array[
    'home_sections', 'experiences', 'skill_categories', 'skills', 'certifications',
    'projects', 'social_links', 'technologies', 'solutions', 'solution_sections',
    'solution_technologies', 'blog_categories', 'blog_posts', 'blog_post_categories'
  ] loop
    execute format('drop policy %I on public.%I', 'clerk_owner_manage_' || t, t);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)',
      'clerk_owner_insert_' || t, t, is_owner);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',
      'clerk_owner_update_' || t, t, is_owner, is_owner);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)',
      'clerk_owner_delete_' || t, t, is_owner);
  end loop;

  foreach t in array array[
    'blog_posts', 'blog_post_categories', 'solutions', 'solution_sections', 'solution_technologies'
  ] loop
    execute format('drop policy %I on public.%I', 'clerk_owner_read_' || t, t);
  end loop;

  execute format($p$
    alter policy "Public can read published blog posts" on public.blog_posts
    using ((status = 'published' and published_at is not null and published_at <= now()) or %s)
  $p$, is_owner);

  execute format($p$
    alter policy "Public can read categories of published posts" on public.blog_post_categories
    using (exists (
      select 1 from public.blog_posts bp
      where bp.id = blog_post_categories.blog_post_id
        and bp.status = 'published' and bp.published_at is not null and bp.published_at <= now()
    ) or %s)
  $p$, is_owner);

  execute format($p$
    alter policy "Public can read published solutions" on public.solutions
    using ((status = 'published' and published_at is not null and published_at <= now()) or %s)
  $p$, is_owner);

  execute format($p$
    alter policy "Public can read sections of published solutions" on public.solution_sections
    using (exists (
      select 1 from public.solutions s
      where s.id = solution_sections.solution_id
        and s.status = 'published' and s.published_at is not null and s.published_at <= now()
    ) or %s)
  $p$, is_owner);

  execute format($p$
    alter policy "Public can read technologies of published solutions" on public.solution_technologies
    using (exists (
      select 1 from public.solutions s
      where s.id = solution_technologies.solution_id
        and s.status = 'published' and s.published_at is not null and s.published_at <= now()
    ) or %s)
  $p$, is_owner);
end $$;

-- skills.category_id is a foreign key without an index.
create index if not exists skills_category_id_idx on public.skills (category_id);

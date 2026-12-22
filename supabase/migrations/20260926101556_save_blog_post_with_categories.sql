create or replace function public.save_blog_post_with_categories(
  p_id uuid,
  p_post jsonb,
  p_category_ids uuid[]
)
returns public.blog_posts
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  saved public.blog_posts;
begin
  if p_post is null or p_category_ids is null
     or array_position(p_category_ids, null) is not null then
    raise exception 'Post and category IDs are required';
  end if;

  if p_id is null then
    insert into public.blog_posts (
      title, slug, excerpt, cover_image_url, content, status,
      featured, published_at, meta_title, meta_description
    ) values (
      p_post->>'title', p_post->>'slug', p_post->>'excerpt',
      p_post->>'cover_image_url', p_post->>'content', p_post->>'status',
      (p_post->>'featured')::boolean,
      (p_post->>'published_at')::timestamptz,
      p_post->>'meta_title', p_post->>'meta_description'
    ) returning * into saved;
  else
    update public.blog_posts set
      title = p_post->>'title',
      slug = p_post->>'slug',
      excerpt = p_post->>'excerpt',
      cover_image_url = p_post->>'cover_image_url',
      content = p_post->>'content',
      status = p_post->>'status',
      featured = (p_post->>'featured')::boolean,
      published_at = (p_post->>'published_at')::timestamptz,
      meta_title = p_post->>'meta_title',
      meta_description = p_post->>'meta_description'
    where id = p_id
    returning * into saved;

    if not found then
      raise exception 'Post was not found or cannot be updated';
    end if;
  end if;

  delete from public.blog_post_categories where blog_post_id = saved.id;
  insert into public.blog_post_categories (blog_post_id, category_id)
  select saved.id, category_id
  from (select distinct unnest(p_category_ids) as category_id) ids;

  return saved;
end;
$function$;

revoke all on function public.save_blog_post_with_categories(uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.save_blog_post_with_categories(uuid, jsonb, uuid[]) to authenticated;

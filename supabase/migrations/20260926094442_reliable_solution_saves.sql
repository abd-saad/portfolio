-- One RPC call is one database transaction. SECURITY INVOKER keeps table RLS active.
create function public.save_solution_with_technologies(
  p_id uuid,
  p_solution jsonb,
  p_technology_ids uuid[]
)
returns public.solutions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved public.solutions;
begin
  if p_solution is null or p_technology_ids is null
     or array_position(p_technology_ids, null) is not null then
    raise exception 'Solution and technology IDs are required';
  end if;

  if p_id is null then
    insert into public.solutions (
      title, slug, excerpt, category, cover_image_url,
      architecture_image_url, github_url, demo_url,
      status, featured, published_at
    ) values (
      p_solution->>'title', p_solution->>'slug', p_solution->>'excerpt',
      p_solution->>'category', p_solution->>'cover_image_url',
      p_solution->>'architecture_image_url', p_solution->>'github_url',
      p_solution->>'demo_url', p_solution->>'status',
      (p_solution->>'featured')::boolean,
      (p_solution->>'published_at')::timestamptz
    ) returning * into saved;
  else
    update public.solutions set
      title = p_solution->>'title',
      slug = p_solution->>'slug',
      excerpt = p_solution->>'excerpt',
      category = p_solution->>'category',
      cover_image_url = p_solution->>'cover_image_url',
      architecture_image_url = p_solution->>'architecture_image_url',
      github_url = p_solution->>'github_url',
      demo_url = p_solution->>'demo_url',
      status = p_solution->>'status',
      featured = (p_solution->>'featured')::boolean,
      published_at = (p_solution->>'published_at')::timestamptz
    where id = p_id
    returning * into saved;

    if not found then
      raise exception 'Solution was not found or cannot be updated';
    end if;
  end if;

  delete from public.solution_technologies where solution_id = saved.id;
  insert into public.solution_technologies (solution_id, technology_id)
  select saved.id, technology_id
  from (select distinct unnest(p_technology_ids) as technology_id) ids;

  return saved;
end;
$$;

revoke all on function public.save_solution_with_technologies(uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.save_solution_with_technologies(uuid, jsonb, uuid[]) to authenticated;

create function public.reorder_solution_sections(
  p_solution_id uuid,
  p_section_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  expected_count integer;
  changed_count integer;
begin
  if p_solution_id is null or p_section_ids is null
     or array_position(p_section_ids, null) is not null then
    raise exception 'Solution and section IDs are required';
  end if;

  -- Lock the parent so simultaneous reorder requests for this solution serialize.
  perform 1 from public.solutions where id = p_solution_id for update;
  if not found then
    raise exception 'Solution was not found or cannot be updated';
  end if;

  select count(*) into expected_count
  from public.solution_sections where solution_id = p_solution_id;

  if expected_count <> cardinality(p_section_ids)
     or (select count(distinct id) from unnest(p_section_ids) as ids(id)) <> expected_count
     or exists (
       select 1 from unnest(p_section_ids) as ids(id)
       where not exists (
         select 1 from public.solution_sections s
         where s.id = ids.id and s.solution_id = p_solution_id
       )
     ) then
    raise exception 'Section list does not match the saved solution sections';
  end if;

  update public.solution_sections
  set position = array_position(p_section_ids, id)
  where solution_id = p_solution_id;
  get diagnostics changed_count = row_count;
  if changed_count <> expected_count then
    raise exception 'Some sections could not be reordered';
  end if;
end;
$$;

revoke all on function public.reorder_solution_sections(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_solution_sections(uuid, uuid[]) to authenticated;

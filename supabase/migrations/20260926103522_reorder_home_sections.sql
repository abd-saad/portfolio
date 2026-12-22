create or replace function public.reorder_home_sections(p_ids integer[])
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  expected_count integer;
begin
  if p_ids is null or array_position(p_ids, null) is not null then
    raise exception 'Section IDs are required';
  end if;

  select count(*) into expected_count from public.home_sections;
  if cardinality(p_ids) <> expected_count
     or (select count(distinct id) from unnest(p_ids) as ids(id)) <> expected_count
     or exists (
       select id from public.home_sections
       except
       select id from unnest(p_ids) as ids(id)
     ) then
    raise exception 'Section order must contain every homepage section exactly once';
  end if;

  update public.home_sections as section
  set sequence = ordered.position
  from unnest(p_ids) with ordinality as ordered(id, position)
  where section.id = ordered.id;
end;
$function$;

revoke all on function public.reorder_home_sections(integer[]) from public, anon;
grant execute on function public.reorder_home_sections(integer[]) to authenticated;

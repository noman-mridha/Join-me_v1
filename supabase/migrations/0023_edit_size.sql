-- The host can change how many people can join after posting.
-- More room lets people from the waiting list in at once, first in line first.
create function public.set_post_size(p_post_id uuid, p_max smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_post public.posts;
  v_count int;
  v_free int;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> auth.uid() then raise exception 'Only the host can change this plan.'; end if;
  if v_post.status <> 'active' or v_post.ends_at <= now() then raise exception 'This plan is no longer open.'; end if;
  if p_max is not null and p_max not between 2 and 20 then raise exception 'Max people can be 2 to 20.'; end if;
  if p_max is not distinct from v_post.max_people then return; end if;
  select count(*) into v_count from public.post_joins where post_id = p_post_id and status <> 'left';
  if p_max is not null and p_max < v_count + 1 then
    raise exception '% already joined, so max people must be at least %.',
      case when v_count = 1 then '1 person has' else v_count || ' people have' end, v_count + 1;
  end if;
  update public.posts set max_people = p_max where id = p_post_id;
  v_free := case when p_max is null then (select count(*) from public.waitlist where post_id = p_post_id)
                 else p_max - 1 - v_count end;
  for i in 1 .. greatest(v_free, 0) loop
    exit when not exists (select 1 from public.waitlist where post_id = p_post_id);
    perform public.promote_waitlist(p_post_id);
  end loop;
end $$;
revoke execute on function public.set_post_size(uuid, smallint) from public, anon;
grant execute on function public.set_post_size(uuid, smallint) to authenticated;

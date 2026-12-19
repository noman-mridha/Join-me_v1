-- Hosts can change a plan's title, time or area after posting. Everyone still in it is told.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed'));

create function public.update_post(
  p_post_id uuid, p_title text, p_area_id smallint,
  p_starts_at timestamptz, p_ends_at timestamptz, p_time_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_title text := btrim(coalesce(p_title, ''));
  v_area smallint;
  v_changes text[] := '{}';
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> v_uid then raise exception 'Only the host can change this plan.'; end if;
  if v_post.status <> 'active' or v_post.ends_at <= now() then
    raise exception 'This plan is no longer open.';
  end if;
  if char_length(v_title) not between 3 and 60 then raise exception 'Give your plan a short title.'; end if;
  if p_time_kind not in ('now', 'fixed', 'flexible') then raise exception 'Pick when.'; end if;
  if p_ends_at <= p_starts_at or p_ends_at <= now() then raise exception 'Pick a later time.'; end if;
  -- A plan that already started keeps its start time unless the host picks a new one.
  if p_starts_at is distinct from v_post.starts_at
     and (p_starts_at < now() - interval '10 minutes' or p_starts_at > now() + interval '7 days') then
    raise exception 'Pick a time within the next 7 days';
  end if;
  if p_time_kind = 'flexible' then
    if p_ends_at > p_starts_at + interval '7 days' then raise exception 'A plan can stay open for at most 7 days'; end if;
  elsif p_ends_at > p_starts_at + interval '12 hours' then
    raise exception 'A plan can last at most 12 hours';
  end if;
  -- Online plans have no area.
  v_area := case when v_post.mode = 'offline' then p_area_id end;
  if v_area is not null and not exists (select 1 from public.areas where id = v_area and is_active) then
    raise exception 'Pick an area from the list.';
  end if;

  if v_title is distinct from v_post.title then v_changes := array_append(v_changes, 'title'); end if;
  if p_time_kind is distinct from v_post.time_kind
     or (p_time_kind = 'fixed' and p_starts_at is distinct from v_post.starts_at) then
    v_changes := array_append(v_changes, 'time');
  end if;
  if v_area is distinct from v_post.area_id then v_changes := array_append(v_changes, 'place'); end if;
  if cardinality(v_changes) = 0 then return; end if;

  update public.posts
     set title = v_title, area_id = v_area, starts_at = p_starts_at, ends_at = p_ends_at, time_kind = p_time_kind
   where id = p_post_id;

  insert into public.notifications (user_id, kind, title, body, link)
  select j.user_id, 'plan_changed', 'Plan changed: ' || v_title,
         'The host changed the ' || array_to_string(v_changes, ', ') || '. Check the plan before you go.',
         '/p/' || p_post_id
  from public.post_joins j
  where j.post_id = p_post_id and j.status <> 'left';
end $$;
revoke execute on function public.update_post(uuid, text, smallint, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.update_post(uuid, text, smallint, timestamptz, timestamptz, text) to authenticated;

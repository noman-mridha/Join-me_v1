-- "Tonight" is gone. A plan's time is one of:
--   now      starts right away, lasts 2 hours
--   fixed    a day and time the host picked
--   flexible "Decide in chat": stays open for 7 days while people agree on a time
alter table public.posts
  add column time_kind text not null default 'fixed'
  check (time_kind in ('now', 'fixed', 'flexible'));
grant insert (time_kind) on public.posts to authenticated;

-- The feed functions return time_kind too. Their result shape changes, so drop and create them again.
drop function public.get_feed(smallint, smallint, public.post_mode);
create function public.get_feed(
  p_area_id smallint, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, ends_at timestamptz, time_kind text,
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean,
  joined_count int, i_joined boolean, distance_km numeric)
language sql stable security definer set search_path = '' as $$
  with f as (
    select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name as area_name,
           p.starts_at, p.ends_at, p.time_kind, p.host_id, pr.first_name, pr.avatar_url, pr.is_verified,
           (select count(*) from public.post_joins j
             where j.post_id = p.id and j.status <> 'left')::int as joined_count,
           exists (select 1 from public.post_joins j
             where j.post_id = p.id and j.user_id = auth.uid() and j.status <> 'left') as i_joined,
           case when a.id is null or ua.id is null then null
                else round((111.0 * sqrt(power(a.lat - ua.lat, 2)
                     + power((a.lng - ua.lng) * cos(radians(ua.lat)), 2)))::numeric, 1)
           end as distance_km
    from public.posts p
    join public.categories c on c.id = p.category_id
    join public.profiles pr on pr.id = p.host_id
    left join public.areas a  on a.id = p.area_id
    left join public.areas ua on ua.id = p_area_id
    where auth.uid() is not null
      and p.status = 'active' and p.ends_at > now() and not pr.is_banned
      and (p_category_id is null or p.category_id = p_category_id)
      and (p_mode is null or p.mode = p_mode)
      and not public.is_blocked_between(p.host_id, auth.uid())
  )
  select * from f order by f.distance_km asc nulls last, f.starts_at asc limit 50;
$$;

drop function public.get_public_feed(smallint, smallint, public.post_mode);
create function public.get_public_feed(
  p_area_id smallint default null, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, time_kind text, joined_count int, distance_km numeric)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name, p.starts_at, p.time_kind,
         (select count(*) from public.post_joins j
           where j.post_id = p.id and j.status <> 'left')::int,
         case when a.id is null or ua.id is null then null
              else round((111.0 * sqrt(power(a.lat - ua.lat, 2)
                   + power((a.lng - ua.lng) * cos(radians(ua.lat)), 2)))::numeric, 1)
         end as distance_km
  from public.posts p
  join public.categories c on c.id = p.category_id
  join public.profiles pr on pr.id = p.host_id
  left join public.areas a  on a.id = p.area_id
  left join public.areas ua on ua.id = p_area_id
  where p.status = 'active' and p.ends_at > now() and not pr.is_banned
    and (p_category_id is null or p.category_id = p_category_id)
    and (p_mode is null or p.mode = p_mode)
  order by distance_km asc nulls last, p.starts_at asc
  limit 50;
$$;
revoke execute on function public.get_public_feed(smallint, smallint, public.post_mode) from public;
grant execute on function public.get_public_feed(smallint, smallint, public.post_mode) to anon, authenticated;

drop function public.get_post(uuid);
create function public.get_post(p_id uuid)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, ends_at timestamptz, time_kind text,
  max_people smallint, is_over boolean, joined_count int,
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean, i_joined boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name, p.starts_at, p.ends_at, p.time_kind,
         p.max_people,
         (p.status <> 'active' or p.ends_at <= now()),
         (select count(*) from public.post_joins j
           where j.post_id = p.id and j.status <> 'left')::int,
         case when auth.uid() is not null then p.host_id end,
         case when auth.uid() is not null then pr.first_name end,
         case when auth.uid() is not null then pr.avatar_url end,
         case when auth.uid() is not null then pr.is_verified end,
         case when auth.uid() is not null then exists (
           select 1 from public.post_joins j
            where j.post_id = p.id and j.user_id = auth.uid() and j.status <> 'left') end
  from public.posts p
  join public.categories c on c.id = p.category_id
  join public.profiles pr on pr.id = p.host_id
  left join public.areas a on a.id = p.area_id
  where p.id = p_id
    and not pr.is_banned
    and (auth.uid() is null or not public.is_blocked_between(p.host_id, auth.uid()));
$$;
revoke execute on function public.get_post(uuid) from public;
grant execute on function public.get_post(uuid) to anon, authenticated;

-- The chat header shows the plan time too.
create or replace function public.get_chat(p_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', c.id,
    'kind', c.kind,
    'title', case when c.kind = 'join' then p.title else 'Free to ' || qc.quiet_phrase || ' tonight' end,
    'emoji', coalesce(pc.emoji, qc.emoji),
    'mode', coalesce(p.mode, 'offline'),
    'starts_at', p.starts_at,
    'time_kind', p.time_kind,
    'area', coalesce(pa.name, qa.name),
    'post_id', p.id,
    'host_id', p.host_id,
    'join_user_id', c.join_user_id,
    'join_status', (select j.status from public.post_joins j
                     where j.post_id = c.post_id and j.user_id = c.join_user_id),
    'blocked', exists (select 1 from public.conversation_members o
                        where o.conversation_id = c.id and o.user_id <> auth.uid()
                          and public.is_blocked_between(o.user_id, auth.uid())),
    'can_message', public.can_message(c.id),
    'members', (select coalesce(json_agg(json_build_object(
                         'id', pr.id, 'first_name', pr.first_name, 'is_verified', pr.is_verified)
                         order by pr.first_name), '[]'::json)
                  from public.conversation_members o
                  join public.profiles pr on pr.id = o.user_id
                 where o.conversation_id = c.id and o.user_id <> auth.uid()))
  from public.conversations c
  left join public.posts p on p.id = c.post_id
  left join public.categories pc on pc.id = p.category_id
  left join public.areas pa on pa.id = p.area_id
  left join public.quiet_matches qm on qm.id = c.match_id
  left join public.categories qc on qc.id = qm.category_id
  left join public.areas qa on qa.id = qm.area_id
  where c.id = p_id and public.is_conversation_member(c.id);
$$;

-- "Decide in chat" plans stay open up to 7 days; other plans still last at most 12 hours.
create or replace function public.posts_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles
                 where id = new.host_id and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile before posting';
  end if;
  if new.starts_at < now() - interval '10 minutes'
     or new.starts_at > now() + interval '7 days' then
    raise exception 'Pick a time within the next 7 days';
  end if;
  if new.time_kind = 'flexible' then
    if new.ends_at > new.starts_at + interval '7 days' then
      raise exception 'A plan can stay open for at most 7 days';
    end if;
  elsif new.ends_at > new.starts_at + interval '12 hours' then
    raise exception 'A plan can last at most 12 hours';
  end if;
  if (select count(*) from public.posts
      where host_id = new.host_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can post up to 5 plans a day';
  end if;
  return new;
end $$;

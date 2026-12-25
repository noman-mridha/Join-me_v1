-- Visitors' plan cards show Ask to join on plans where the host approves people,
-- and Full on plans with no spot left.
drop function public.get_public_feed(smallint, smallint, public.post_mode);
create function public.get_public_feed(
  p_area_id smallint default null, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, time_kind text, joined_count int,
  distance_km numeric, game_name text, needs_approval boolean, is_full boolean)
language sql stable security definer set search_path = '' as $$
  select f.id, f.title, f.slug, f.name, f.emoji, f.mode, f.area_name, f.starts_at, f.time_kind, f.joined,
         f.distance_km, f.game_name, f.needs_approval,
         (f.max_people is not null and f.joined + 1 >= f.max_people)
  from (
    select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name as area_name, p.starts_at, p.time_kind,
           (select count(*) from public.post_joins j
             where j.post_id = p.id and j.status <> 'left')::int as joined,
           case when a.id is null or ua.id is null then null
                else round((111.0 * sqrt(power(a.lat - ua.lat, 2)
                     + power((a.lng - ua.lng) * cos(radians(ua.lat)), 2)))::numeric, 1)
           end as distance_km,
           p.game_name, p.needs_approval, p.max_people
    from public.posts p
    join public.categories c on c.id = p.category_id
    join public.profiles pr on pr.id = p.host_id
    left join public.areas a  on a.id = p.area_id
    left join public.areas ua on ua.id = p_area_id
    where p.status = 'active' and p.ends_at > now() and not pr.is_banned
      and (p_category_id is null or p.category_id = p_category_id)
      and (p_mode is null or p.mode = p_mode)
  ) f
  order by f.distance_km asc nulls last, f.starts_at asc
  limit 50;
$$;
revoke execute on function public.get_public_feed(smallint, smallint, public.post_mode) from public;
grant execute on function public.get_public_feed(smallint, smallint, public.post_mode) to anon, authenticated;

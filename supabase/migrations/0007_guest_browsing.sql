-- Join Me: visitors can look around before signing in.
-- Guests see activities only (category, title, area, time, how many joined). Never a name, photo or profile.
-- Profiles, chats, quiet taps, notifications and everything else stay closed to signed-out visitors.

grant select on public.areas, public.categories, public.activity_events to anon;
create policy "guests read areas"      on public.areas           for select to anon using (true);
create policy "guests read categories" on public.categories      for select to anon using (true);
create policy "guests read activity"   on public.activity_events for select to anon using (true);

create or replace function public.get_public_feed(
  p_area_id smallint default null, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, joined_count int, distance_km numeric)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name, p.starts_at,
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

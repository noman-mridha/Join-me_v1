-- One plan, for its own page (/p/[id]) and shared links.
-- Visitors see the activity only, like the guest feed: never the host's name or photo.
-- Signed-in members also see the host and whether they joined. Blocked and banned hosts stay hidden.
create or replace function public.get_post(p_id uuid)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, ends_at timestamptz,
  max_people smallint, is_over boolean, joined_count int,
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean, i_joined boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name, p.starts_at, p.ends_at,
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

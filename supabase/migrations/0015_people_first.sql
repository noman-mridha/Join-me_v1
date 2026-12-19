-- People first. Join Me is about meeting people, so the category row now starts with
-- ways to meet and talk, then a few games, then more ways to meet, and "Online games" last.
-- Every other online game goes under "Online games", where a plan can name the game.

-- 1. Categories: rename two, add new ones, and set the order.
insert into public.categories (slug, name, emoji, quiet_phrase, supports_online, supports_offline, sort_order)
values
  ('deep-talk',          'Deep talk',          '💭', 'have a deep talk',         true,  true,  1),
  ('just-talking',       'Casual chat',        '💬', 'have a casual chat',       true,  true,  2),
  ('coffee',             'Tea or coffee',      '☕', 'get tea or coffee',        false, true,  3),
  ('walks',              'Walks',              '🚶', 'go for a walk',            false, true,  4),
  ('eat-together',       'Eat together',       '🍽️', 'eat together',             false, true,  5),
  ('study-together',     'Study together',     '📚', 'study together',           true,  true,  6),
  ('share-advice',       'Share advice',       '💡', 'share advice',             true,  true,  7),
  ('chess',              'Chess',              '♟️', 'play chess',               true,  true,  8),
  ('ludo',               'Ludo',               '🎲', 'play ludo',                true,  true,  9),
  ('cricket',            'Cricket',            '🏏', 'play cricket',             false, true,  10),
  ('board-games',        'Board games',        '🧩', 'play board games',         true,  true,  11),
  ('new-in-town',        'New in town',        '🏙️', 'meet people in a new town', false, true,  12),
  ('practice-english',   'Practice English',   '🔤', 'practice English',         true,  true,  13),
  ('someone-to-talk-to', 'Someone to talk to', '🤝', 'talk and listen',          true,  true,  14),
  ('work-out',           'Work out together',  '🏃', 'work out together',        false, true,  15),
  ('pray-together',      'Pray together',      '🙏', 'pray together',            false, true,  16),
  ('explore-city',       'Explore the city',   '🗺️', 'explore the city',         false, true,  17),
  ('make-something',     'Make something',     '🎨', 'make something together',  true,  true,  18),
  ('online-games',       'Online games',       '🎮', 'play online games',        true,  false, 19)
on conflict (slug) do update set
  name = excluded.name, emoji = excluded.emoji, quiet_phrase = excluded.quiet_phrase,
  supports_online = excluded.supports_online, supports_offline = excluded.supports_offline,
  sort_order = excluded.sort_order;

-- 2. An "Online games" plan can name the game, e.g. Free Fire. Optional.
alter table public.posts
  add column game_name text check (game_name is null or char_length(game_name) between 2 and 30);
grant insert (game_name) on public.posts to authenticated;

create or replace function public.posts_game_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.game_name is not null and not exists (
       select 1 from public.categories where id = new.category_id and slug = 'online-games') then
    raise exception 'Only online game plans can name a game.';
  end if;
  return new;
end $$;
create trigger posts_game_guard before insert or update of game_name, category_id on public.posts
  for each row execute function public.posts_game_guard();

-- 3. Feed, plan page and chat show the game name. Result shapes change, so drop and create again.
drop function public.get_feed(smallint, smallint, public.post_mode);
create function public.get_feed(
  p_area_id smallint, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, ends_at timestamptz, time_kind text,
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean,
  joined_count int, i_joined boolean, distance_km numeric, game_name text)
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
           end as distance_km,
           p.game_name as game_name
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
revoke execute on function public.get_feed(smallint, smallint, public.post_mode) from public, anon;
grant execute on function public.get_feed(smallint, smallint, public.post_mode) to authenticated;

drop function public.get_public_feed(smallint, smallint, public.post_mode);
create function public.get_public_feed(
  p_area_id smallint default null, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, time_kind text, joined_count int,
  distance_km numeric, game_name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name, p.starts_at, p.time_kind,
         (select count(*) from public.post_joins j
           where j.post_id = p.id and j.status <> 'left')::int,
         case when a.id is null or ua.id is null then null
              else round((111.0 * sqrt(power(a.lat - ua.lat, 2)
                   + power((a.lng - ua.lng) * cos(radians(ua.lat)), 2)))::numeric, 1)
         end as distance_km,
         p.game_name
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
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean, i_joined boolean,
  game_name text)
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
            where j.post_id = p.id and j.user_id = auth.uid() and j.status <> 'left') end,
         p.game_name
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

-- The chat header names the game too.
create or replace function public.get_chat(p_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', c.id,
    'kind', c.kind,
    'title', case when c.kind = 'join' then p.title else 'Free to ' || qc.quiet_phrase end,
    'emoji', coalesce(pc.emoji, qc.emoji),
    'mode', coalesce(p.mode, 'offline'),
    'starts_at', p.starts_at,
    'time_kind', p.time_kind,
    'game', p.game_name,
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

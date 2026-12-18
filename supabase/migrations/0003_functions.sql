-- Home feed: live posts, nearest area first
create or replace function public.get_feed(
  p_area_id smallint, p_category_id smallint default null, p_mode public.post_mode default null)
returns table (
  id uuid, title text, category_slug text, category_name text, emoji text,
  mode public.post_mode, area_name text, starts_at timestamptz, ends_at timestamptz,
  host_id uuid, host_first_name text, host_avatar_url text, host_is_verified boolean,
  joined_count int, i_joined boolean, distance_km numeric)
language sql stable security definer set search_path = '' as $$
  with f as (
    select p.id, p.title, c.slug, c.name, c.emoji, p.mode, a.name as area_name,
           p.starts_at, p.ends_at, p.host_id, pr.first_name, pr.avatar_url, pr.is_verified,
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

-- Tap Join: records the join, opens (or reopens) the 1-to-1 chat, notifies the host
create or replace function public.join_post(p_post_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_name text;
  v_count int;
  v_conv uuid;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.status <> 'active' or v_post.ends_at <= now()
     or public.is_blocked_between(v_post.host_id, v_uid) then
    raise exception 'This plan is no longer open';
  end if;
  if v_post.host_id = v_uid then raise exception 'This is your own plan'; end if;
  select first_name into v_name from public.profiles
   where id = v_uid and onboarded_at is not null and not is_banned;
  if v_name is null then raise exception 'Finish your profile first'; end if;
  select count(*) into v_count from public.post_joins
   where post_id = p_post_id and status <> 'left' and user_id <> v_uid;
  if v_post.max_people is not null and v_count + 1 >= v_post.max_people then
    raise exception 'This plan is full';
  end if;

  insert into public.post_joins (post_id, user_id) values (p_post_id, v_uid)
  on conflict (post_id, user_id) do update set status = 'joined'
    where public.post_joins.status = 'left';

  insert into public.conversations (kind, post_id, join_user_id)
  values ('join', p_post_id, v_uid)
  on conflict (post_id, join_user_id) do nothing
  returning id into v_conv;

  if v_conv is null then
    select id into v_conv from public.conversations
     where post_id = p_post_id and join_user_id = v_uid;
  else
    insert into public.conversation_members (conversation_id, user_id)
    values (v_conv, v_post.host_id), (v_conv, v_uid);
    insert into public.notifications (user_id, kind, title, body, link)
    values (v_post.host_id, 'join', v_name || ' wants to join', v_post.title, '/chats/' || v_conv);
  end if;
  return v_conv;
end $$;

-- Host taps "Confirm plan" in the chat
create or replace function public.confirm_join(p_post_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_title text; v_conv uuid;
begin
  select title into v_title from public.posts where id = p_post_id and host_id = auth.uid();
  if v_title is null then raise exception 'Only the host can confirm'; end if;
  update public.post_joins set status = 'confirmed'
   where post_id = p_post_id and user_id = p_user_id and status = 'joined';
  if not found then return; end if;
  select id into v_conv from public.conversations where post_id = p_post_id and join_user_id = p_user_id;
  insert into public.notifications (user_id, kind, title, body, link)
  values (p_user_id, 'join_confirmed', 'Plan confirmed', v_title, '/chats/' || v_conv);
end $$;

-- Host answers "Did you meet?" after the start time. Feeds the anonymous strip.
create or replace function public.mark_meetup(p_post_id uuid, p_happened boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_post public.posts; v_joined int;
begin
  update public.posts set meetup_happened = p_happened
   where id = p_post_id and host_id = auth.uid() and starts_at <= now() and meetup_happened is null
  returning * into v_post;
  if not found then return; end if;
  select count(*) into v_joined from public.post_joins where post_id = p_post_id and status <> 'left';
  if p_happened and v_joined >= 1 then
    insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    values ('met', v_post.category_id, v_post.area_id, v_post.mode, v_joined + 1);
  end if;
end $$;

-- Profile: meetup history and hosted count
create or replace function public.get_meetup_history(p_user_id uuid)
returns table (post_id uuid, title text, category_name text, emoji text,
               area_name text, starts_at timestamptz, joined_count int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title, c.name, c.emoji, a.name, p.starts_at,
         (select count(*) from public.post_joins j
           where j.post_id = p.id and j.status <> 'left')::int
  from public.posts p
  join public.categories c on c.id = p.category_id
  left join public.areas a on a.id = p.area_id
  where auth.uid() is not null and p.host_id = p_user_id
    and p.status = 'active' and p.ends_at <= now()
    and coalesce(p.meetup_happened, true)
    and not public.is_blocked_between(p_user_id, auth.uid())
  order by p.starts_at desc limit 30;
$$;

create or replace function public.get_hosted_count(p_user_id uuid)
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.posts p
  where auth.uid() is not null and p.host_id = p_user_id
    and p.status = 'active' and p.ends_at <= now() and coalesce(p.meetup_happened, true)
    and exists (select 1 from public.post_joins j where j.post_id = p.id and j.status <> 'left');
$$;

-- Quiet tap: save a private tap, match when 2+ people in the same area want the same thing
create or replace function public.quiet_tap(p_category_id smallint, p_area_id smallint)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_today   date := (now() at time zone 'Asia/Dhaka')::date;
  v_expires timestamptz := ((v_today + 1)::timestamp + interval '2 hours') at time zone 'Asia/Dhaka';
  v_tap     uuid;
  v_group   uuid[];
  v_n       int;
  v_match   uuid;
  v_phrase  text;
  c_min constant int := 2;
  c_max constant int := 4;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile first';
  end if;
  if (select count(*) from public.quiet_taps where user_id = v_uid and for_date = v_today) >= 5 then
    raise exception 'That is enough quiet taps for today. Try again tomorrow.';
  end if;

  -- one matching run at a time per (category, area, day)
  perform pg_advisory_xact_lock(hashtext(format('quiet:%s:%s:%s', p_category_id, p_area_id, v_today)));

  insert into public.quiet_taps (user_id, category_id, area_id, for_date, expires_at)
  values (v_uid, p_category_id, p_area_id, v_today, v_expires)
  on conflict (user_id, category_id, for_date) where withdrawn_at is null do nothing
  returning id into v_tap;
  if v_tap is null then
    return json_build_object('status', 'already_tapped');
  end if;

  select array_agg(s.id) into v_group from (
    select t.id from public.quiet_taps t
    join public.profiles pr on pr.id = t.user_id and not pr.is_banned
    where t.category_id = p_category_id and t.area_id = p_area_id and t.for_date = v_today
      and t.withdrawn_at is null and t.match_id is null and t.expires_at > now()
      and not exists (select 1 from public.blocks b
        where (b.blocker_id = t.user_id and b.blocked_id = v_uid)
           or (b.blocker_id = v_uid and b.blocked_id = t.user_id))
    order by (t.user_id = v_uid) desc, t.created_at asc
    limit c_max) s;

  v_n := coalesce(array_length(v_group, 1), 0);
  if v_n < c_min then
    return json_build_object('status', 'waiting');
  end if;

  insert into public.quiet_matches (category_id, area_id, for_date, expires_at)
  values (p_category_id, p_area_id, v_today, v_expires) returning id into v_match;
  update public.quiet_taps set match_id = v_match where id = any(v_group);
  insert into public.quiet_match_members (match_id, user_id, tap_id)
    select v_match, user_id, id from public.quiet_taps where id = any(v_group);

  select quiet_phrase into v_phrase from public.categories where id = p_category_id;
  insert into public.notifications (user_id, kind, title, body, link)
    select user_id, 'quiet_match',
           (array['Two','Three','Four'])[v_n - 1] || ' people nearby want to ' || v_phrase || ' tonight',
           'Want to meet? Names stay hidden until everyone says yes.',
           '/quiet/match/' || v_match
    from public.quiet_taps where id = any(v_group);

  return json_build_object('status', 'matched', 'match_id', v_match);
end $$;

-- Answer a match. Names are revealed only when everyone says yes.
create or replace function public.respond_quiet_match(p_match_id uuid, p_yes boolean)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.quiet_matches;
  v_conv uuid;
begin
  select * into v_m from public.quiet_matches where id = p_match_id for update;
  if not found or not exists (select 1 from public.quiet_match_members
                              where match_id = p_match_id and user_id = v_uid) then
    raise exception 'Match not found';
  end if;
  if v_m.status <> 'pending' or v_m.expires_at <= now() then
    return json_build_object('status', v_m.status);
  end if;

  update public.quiet_match_members
     set answer = case when p_yes then 'yes'::public.match_answer else 'no'::public.match_answer end,
         answered_at = now()
   where match_id = p_match_id and user_id = v_uid and answer = 'pending';

  if not p_yes then
    update public.quiet_matches set status = 'cancelled' where id = p_match_id;
    update public.quiet_taps set withdrawn_at = now() where match_id = p_match_id and user_id = v_uid;
    update public.quiet_taps set match_id = null       where match_id = p_match_id and user_id <> v_uid;
    insert into public.notifications (user_id, kind, title, body, link)
      select user_id, 'match_cancelled', 'Not this time',
             'This group didn''t come together. Your quiet tap is still on, and we''ll let you know if others join.',
             '/quiet'
      from public.quiet_match_members where match_id = p_match_id and user_id <> v_uid;
    return json_build_object('status', 'cancelled');
  end if;

  if exists (select 1 from public.quiet_match_members
             where match_id = p_match_id and answer <> 'yes') then
    return json_build_object('status', 'waiting_for_others');
  end if;

  -- Everyone said yes: open the group chat and reveal first names
  insert into public.conversations (kind, match_id) values ('quiet_match', p_match_id)
  returning id into v_conv;
  insert into public.conversation_members (conversation_id, user_id)
    select v_conv, user_id from public.quiet_match_members where match_id = p_match_id;
  update public.quiet_matches set status = 'confirmed', conversation_id = v_conv where id = p_match_id;
  insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    select 'planned', v_m.category_id, v_m.area_id, 'offline', count(*)
    from public.quiet_match_members where match_id = p_match_id;
  insert into public.notifications (user_id, kind, title, body, link)
    select user_id, 'match_confirmed', 'Everyone said yes!',
           'Say hi and pick a public place to meet.', '/chats/' || v_conv
    from public.quiet_match_members where match_id = p_match_id;
  return json_build_object('status', 'confirmed', 'conversation_id', v_conv);
end $$;

-- Match screen data: how many people, never who
create or replace function public.get_quiet_match(p_match_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', m.id, 'status', m.status, 'expired', m.expires_at <= now(),
    'category', c.name, 'emoji', c.emoji, 'phrase', c.quiet_phrase, 'area', a.name,
    'people_count', (select count(*) from public.quiet_match_members x where x.match_id = m.id),
    'my_answer', me.answer, 'conversation_id', m.conversation_id)
  from public.quiet_matches m
  join public.quiet_match_members me on me.match_id = m.id and me.user_id = auth.uid()
  join public.categories c on c.id = m.category_id
  join public.areas a on a.id = m.area_id
  where m.id = p_match_id;
$$;

-- Take back a tap that has not matched yet
create or replace function public.withdraw_quiet_tap(p_tap_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.quiet_taps set withdrawn_at = now()
   where id = p_tap_id and user_id = auth.uid() and match_id is null and withdrawn_at is null;
$$;

-- Only signed-in users may call functions
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

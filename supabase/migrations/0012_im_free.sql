-- Quiet becomes "I'm free": you say how long you are free (1 hour, today or this week),
-- and people are matched by activity only. Areas are no longer needed.
alter table public.quiet_taps alter column area_id drop not null;
alter table public.quiet_matches alter column area_id drop not null;
alter table public.quiet_taps
  add column free_for text not null default 'today' check (free_for in ('hour', 'today', 'week'));

-- One active status per person per activity is now checked inside quiet_tap (it depends on expiry time).
drop index if exists public.quiet_taps_one_active;
drop index if exists public.quiet_taps_pool_idx;
create index quiet_taps_pool_idx
  on public.quiet_taps (category_id, expires_at) where withdrawn_at is null and match_id is null;

drop function public.quiet_tap(smallint, smallint);
create function public.quiet_tap(p_category_id smallint, p_free_for text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_today   date := (now() at time zone 'Asia/Dhaka')::date;
  v_expires timestamptz;
  v_tap     uuid;
  v_group   uuid[];
  v_n       int;
  v_match   uuid;
  v_match_expires timestamptz;
  v_phrase  text;
  c_min constant int := 2;
  c_max constant int := 4;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile first';
  end if;
  v_expires := case p_free_for
    when 'hour'  then now() + interval '1 hour'
    when 'today' then ((v_today + 1)::timestamp at time zone 'Asia/Dhaka')
    when 'week'  then now() + interval '7 days'
  end;
  if v_expires is null then raise exception 'Pick how long you are free'; end if;
  if (select count(*) from public.quiet_taps where user_id = v_uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'That is enough for today. Try again tomorrow.';
  end if;

  -- one matching run at a time per activity
  perform pg_advisory_xact_lock(hashtext(format('quiet:%s', p_category_id)));

  if exists (select 1 from public.quiet_taps
             where user_id = v_uid and category_id = p_category_id
               and withdrawn_at is null and expires_at > now()) then
    return json_build_object('status', 'already_tapped');
  end if;

  insert into public.quiet_taps (user_id, category_id, area_id, for_date, expires_at, free_for)
  values (v_uid, p_category_id, null, v_today, v_expires, p_free_for)
  returning id into v_tap;

  select array_agg(s.id) into v_group from (
    select t.id from public.quiet_taps t
    join public.profiles pr on pr.id = t.user_id and not pr.is_banned
    where t.category_id = p_category_id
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

  -- Everyone gets at least an hour to answer, at most a day.
  select least(now() + interval '1 day', greatest(now() + interval '1 hour', min(t.expires_at)))
    into v_match_expires from public.quiet_taps t where t.id = any(v_group);

  insert into public.quiet_matches (category_id, area_id, for_date, expires_at)
  values (p_category_id, null, v_today, v_match_expires) returning id into v_match;
  update public.quiet_taps set match_id = v_match where id = any(v_group);
  insert into public.quiet_match_members (match_id, user_id, tap_id)
    select v_match, user_id, id from public.quiet_taps where id = any(v_group);

  select quiet_phrase into v_phrase from public.categories where id = p_category_id;
  insert into public.notifications (user_id, kind, title, body, link)
    select user_id, 'quiet_match',
           (array['Two','Three','Four'])[v_n - 1] || ' people are free to ' || v_phrase,
           'Want to connect? Names stay hidden until everyone says yes.',
           '/quiet/match/' || v_match
    from public.quiet_taps where id = any(v_group);

  return json_build_object('status', 'matched', 'match_id', v_match);
end $$;
revoke execute on function public.quiet_tap(smallint, text) from public, anon;
grant execute on function public.quiet_tap(smallint, text) to authenticated;

-- Match screen data: how many people, never who. No area any more.
create or replace function public.get_quiet_match(p_match_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', m.id, 'status', m.status, 'expired', m.expires_at <= now(), 'expires_at', m.expires_at,
    'category', c.name, 'emoji', c.emoji, 'phrase', c.quiet_phrase, 'area', a.name,
    'people_count', (select count(*) from public.quiet_match_members x where x.match_id = m.id),
    'my_answer', me.answer, 'conversation_id', m.conversation_id)
  from public.quiet_matches m
  join public.quiet_match_members me on me.match_id = m.id and me.user_id = auth.uid()
  join public.categories c on c.id = m.category_id
  left join public.areas a on a.id = m.area_id
  where m.id = p_match_id;
$$;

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
             'This group didn''t come together. You are still marked as free, and we''ll let you know if others join.',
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
           'Say hi and agree on a time. If you meet in person, pick a public place.', '/chats/' || v_conv
    from public.quiet_match_members where match_id = p_match_id;
  return json_build_object('status', 'confirmed', 'conversation_id', v_conv);
end $$;

-- Chat titles for free-status groups no longer say "tonight".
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

-- 0011 created get_feed again; keep it for signed-in members only, as before.
revoke execute on function public.get_feed(smallint, smallint, public.post_mode) from public, anon;
grant execute on function public.get_feed(smallint, smallint, public.post_mode) to authenticated;

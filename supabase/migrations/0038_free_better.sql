-- "I'm free", made better: say when (now, this evening, tomorrow, this weekend) and how
-- (online or in person, and where). People are matched only with others who chose the same
-- when and how, nearby people first. Hints before saying yes, and a gentle notice when the
-- free time ends with no match.

alter table public.quiet_taps drop constraint quiet_taps_free_for_check;
alter table public.quiet_taps add constraint quiet_taps_free_for_check
  check (free_for = any (array['hour', 'today', 'week', 'now', 'evening', 'tomorrow', 'weekend']::text[]));
alter table public.quiet_taps
  add column mode public.post_mode not null default 'offline',
  add column slot_key text,
  add column ended_notice_at timestamptz;
-- Taps that already ended don't get a late notice.
update public.quiet_taps set ended_notice_at = now() where expires_at <= now();

alter table public.quiet_matches add column mode public.post_mode not null default 'offline';

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array[
  'join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled', 'join_left',
  'plan_cancelled', 'plan_changed', 'join_request', 'join_accepted', 'join_declined', 'waitlist_in',
  'join_removed', 'plan_reminder', 'new_report', 'new_feedback', 'new_plan', 'meet_again', 'free_ended'
]::text[]));

create or replace function public.say_free(
  p_category_id smallint, p_when text, p_mode text, p_area_id smallint default null,
  p_time_zone text default 'Asia/Dhaka'
) returns json
language plpgsql security definer set search_path = '' as $function$
declare
  v_uid     uuid := auth.uid();
  v_tz      text := case when exists (select 1 from pg_timezone_names where name = p_time_zone)
                         then p_time_zone else 'Asia/Dhaka' end;
  v_local   timestamp := now() at time zone v_tz;
  v_today   date := v_local::date;
  v_dow     int := extract(dow from v_local)::int; -- 0 Sunday ... 5 Friday, 6 Saturday
  v_fri     date;
  v_mode    public.post_mode;
  v_area    smallint;
  v_expires timestamptz;
  v_key     text;
  v_tap     uuid;
  v_group   uuid[];
  v_n       int;
  v_match   uuid;
  v_match_expires timestamptz;
  v_match_area smallint;
  v_phrase  text;
  c_min constant int := 2;
  c_max constant int := 4;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile first';
  end if;
  if p_mode not in ('online', 'offline') then raise exception 'Pick online or in person'; end if;
  v_mode := p_mode::public.post_mode;
  v_area := case when v_mode = 'offline' then p_area_id end;
  if v_area is not null and not exists (select 1 from public.areas where id = v_area and is_active) then
    raise exception 'Pick an area from the list';
  end if;

  case p_when
    when 'now' then
      v_expires := now() + interval '2 hours';
      v_key := 'now';
    when 'evening' then
      if extract(hour from v_local) >= 22 then raise exception 'It''s late for this evening. Try Tomorrow.'; end if;
      v_expires := ((v_today + time '23:00') at time zone v_tz);
      v_key := 'evening:' || v_today;
    when 'tomorrow' then
      v_expires := ((v_today + 2)::timestamp at time zone v_tz);
      v_key := 'day:' || (v_today + 1);
    when 'weekend' then
      -- Friday and Saturday, the weekend in Bangladesh.
      v_fri := case v_dow when 5 then v_today when 6 then v_today - 1 else v_today + ((5 - v_dow + 7) % 7) end;
      v_expires := ((v_fri + 2)::timestamp at time zone v_tz);
      v_key := 'weekend:' || v_fri;
    else
      raise exception 'Pick when you are free';
  end case;

  if (select count(*) from public.quiet_taps where user_id = v_uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'That is enough for today. Try again tomorrow.';
  end if;

  perform pg_advisory_xact_lock(hashtext(format('quiet:%s', p_category_id)));

  if exists (select 1 from public.quiet_taps
             where user_id = v_uid and category_id = p_category_id
               and withdrawn_at is null and expires_at > now()) then
    return json_build_object('status', 'already_tapped');
  end if;

  insert into public.quiet_taps (user_id, category_id, area_id, for_date, expires_at, free_for, mode, slot_key)
  values (v_uid, p_category_id, v_area, v_today, v_expires, p_when, v_mode, v_key)
  returning id into v_tap;

  -- Same activity, same when, same how. In person: people in your area first.
  select array_agg(s.id) into v_group from (
    select t.id from public.quiet_taps t
    join public.profiles pr on pr.id = t.user_id and not pr.is_banned
    where t.category_id = p_category_id and t.mode = v_mode and t.slot_key = v_key
      and t.withdrawn_at is null and t.match_id is null and t.expires_at > now()
      and not exists (select 1 from public.blocks b
        where (b.blocker_id = t.user_id and b.blocked_id = v_uid)
           or (b.blocker_id = v_uid and b.blocked_id = t.user_id))
    order by (t.user_id = v_uid) desc,
             (v_area is not null and t.area_id = v_area) desc,
             t.created_at asc
    limit c_max) s;

  v_n := coalesce(array_length(v_group, 1), 0);
  if v_n < c_min then
    return json_build_object('status', 'waiting');
  end if;

  select least(now() + interval '1 day', greatest(now() + interval '1 hour', min(t.expires_at))),
         case when count(distinct t.area_id) = 1 and count(t.area_id) = count(*) then min(t.area_id) end
    into v_match_expires, v_match_area
    from public.quiet_taps t where t.id = any(v_group);

  insert into public.quiet_matches (category_id, area_id, for_date, expires_at, mode)
  values (p_category_id, v_match_area, v_today, v_match_expires, v_mode) returning id into v_match;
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
end $function$;
revoke execute on function public.say_free(smallint, text, text, smallint, text) from public, anon;
grant execute on function public.say_free(smallint, text, text, smallint, text) to authenticated;

-- The group chat message and the activity line follow the match's own mode now.
create or replace function public.respond_quiet_match(p_match_id uuid, p_yes boolean)
returns json
language plpgsql security definer set search_path = '' as $function$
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

  insert into public.conversations (kind, match_id) values ('quiet_match', p_match_id)
  returning id into v_conv;
  insert into public.conversation_members (conversation_id, user_id)
    select v_conv, user_id from public.quiet_match_members where match_id = p_match_id;
  update public.quiet_matches set status = 'confirmed', conversation_id = v_conv where id = p_match_id;
  insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    select 'planned', v_m.category_id, v_m.area_id, v_m.mode, count(*)
    from public.quiet_match_members where match_id = p_match_id;
  insert into public.notifications (user_id, kind, title, body, link)
    select user_id, 'match_confirmed', 'Everyone said yes!',
           case when v_m.mode = 'online' then 'Say hi and agree when to start online.'
                else 'Say hi and pick a public place to meet.' end,
           '/chats/' || v_conv
    from public.quiet_match_members where match_id = p_match_id;
  return json_build_object('status', 'confirmed', 'conversation_id', v_conv);
end $function$;

-- Match screen data now also says online or in person.
create or replace function public.get_quiet_match(p_match_id uuid)
returns json
language sql stable security definer set search_path = '' as $function$
  select json_build_object(
    'id', m.id, 'status', m.status, 'expired', m.expires_at <= now(), 'expires_at', m.expires_at,
    'category', c.name, 'emoji', c.emoji, 'phrase', c.quiet_phrase, 'area', a.name, 'mode', m.mode,
    'people_count', (select count(*) from public.quiet_match_members x where x.match_id = m.id),
    'my_answer', me.answer, 'conversation_id', m.conversation_id)
  from public.quiet_matches m
  join public.quiet_match_members me on me.match_id = m.id and me.user_id = auth.uid()
  join public.categories c on c.id = m.category_id
  left join public.areas a on a.id = m.area_id
  where m.id = p_match_id;
$function$;

-- Hints before saying yes, never names: what you share with the others, how many people
-- each of them has met through Join Me, and how many are verified.
create or replace function public.get_quiet_match_hints(p_match_id uuid)
returns json
language sql stable security definer set search_path = '' as $function$
  with me as (
    select auth.uid() as id
    where exists (select 1 from public.quiet_match_members x
                  join public.quiet_matches m on m.id = x.match_id and m.status = 'pending'
                  where x.match_id = p_match_id and x.user_id = auth.uid())
  ),
  others as (
    select x.user_id from public.quiet_match_members x, me
    where x.match_id = p_match_id and x.user_id <> me.id
  )
  select json_build_object(
    'interests', coalesce((select json_agg(distinct c.emoji || ' ' || c.name)
       from public.profile_interests mine join me on mine.profile_id = me.id
       join public.profile_interests theirs on theirs.category_id = mine.category_id
       join others o on o.user_id = theirs.profile_id
       join public.categories c on c.id = mine.category_id), '[]'::json),
    'languages', coalesce((select json_agg(distinct l)
       from me, public.profiles pm, unnest(pm.languages) l
       where pm.id = me.id and exists (select 1 from others o join public.profiles po on po.id = o.user_id
                                       where l = any(po.languages))), '[]'::json),
    'looking_for', coalesce((select json_agg(distinct l)
       from me, public.profiles pm, unnest(pm.looking_for) l
       where pm.id = me.id and exists (select 1 from others o join public.profiles po on po.id = o.user_id
                                       where l = any(po.looking_for))), '[]'::json),
    'met', coalesce((select json_agg(n order by n desc) from (
       select (select count(distinct cf.from_user) from public.meetup_confirmations cf
               where cf.to_user = o.user_id)::int as n
       from others o) s), '[]'::json),
    'verified', (select count(*) from others o join public.profiles po on po.id = o.user_id where po.is_verified)::int
  )
  from me;
$function$;
revoke execute on function public.get_quiet_match_hints(uuid) from public, anon;
grant execute on function public.get_quiet_match_hints(uuid) to authenticated;

-- A gentle notice when someone's free time ends and nobody matched.
create or replace function public.notify_free_ended() returns void
language plpgsql security definer set search_path = '' as $function$
begin
  with ended as (
    update public.quiet_taps t set ended_notice_at = now()
    where t.ended_notice_at is null and t.withdrawn_at is null and t.match_id is null
      and t.expires_at <= now() and t.expires_at > now() - interval '1 day'
      and t.free_for in ('now', 'evening', 'tomorrow', 'weekend')
    returning t.user_id, t.category_id
  )
  insert into public.notifications (user_id, kind, title, body, link)
  select e.user_id, 'free_ended', 'No one else was free to ' || c.quiet_phrase || ' this time',
         'Want to post a plan instead? People can join it any time.', '/new?c=' || c.slug
  from ended e join public.categories c on c.id = e.category_id;
end $function$;
revoke execute on function public.notify_free_ended() from public, anon, authenticated;
select cron.schedule('free-ended', '*/10 * * * *', 'select public.notify_free_ended()');

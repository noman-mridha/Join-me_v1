-- Times show in each person's own time zone.
-- time_zone is empty until someone picks one; then the app follows their phone, and Dhaka if unknown.
alter table public.profiles
  add column time_zone text check (time_zone is null or char_length(time_zone) between 1 and 64);
grant update (time_zone) on public.profiles to authenticated;

-- "Free today" ends at midnight in your own time zone.
drop function public.quiet_tap(smallint, text);
create function public.quiet_tap(p_category_id smallint, p_free_for text, p_time_zone text default 'Asia/Dhaka')
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_tz      text := case when exists (select 1 from pg_timezone_names where name = p_time_zone)
                         then p_time_zone else 'Asia/Dhaka' end;
  v_today   date := (now() at time zone v_tz)::date;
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
    when 'today' then ((v_today + 1)::timestamp at time zone v_tz)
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
revoke execute on function public.quiet_tap(smallint, text, text) from public, anon;
grant execute on function public.quiet_tap(smallint, text, text) to authenticated;

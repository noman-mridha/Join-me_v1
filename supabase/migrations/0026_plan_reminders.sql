-- About an hour before a plan with a set time starts, the host and everyone in it
-- get a reminder notice. A scheduled job checks every 10 minutes.

create extension if not exists pg_cron;

alter table public.posts add column reminded_at timestamptz;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined', 'waitlist_in', 'join_removed',
                  'plan_reminder'));

-- A new start time gets a new reminder.
create function public.reset_plan_reminder()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.starts_at is distinct from old.starts_at then new.reminded_at := null; end if;
  return new;
end $$;
revoke all on function public.reset_plan_reminder() from public, anon, authenticated;
create trigger reset_plan_reminder before update of starts_at on public.posts
  for each row execute function public.reset_plan_reminder();

create function public.send_plan_reminders()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_sent int;
begin
  -- Plans with a set time starting within the hour, posted well before that hour began.
  with due as (
    update public.posts set reminded_at = now()
     where status = 'active' and time_kind = 'fixed' and reminded_at is null
       and starts_at > now() and starts_at <= now() + interval '60 minutes'
       and created_at < starts_at - interval '75 minutes'
    returning id, title, starts_at, host_id
  )
  insert into public.notifications (user_id, kind, title, body, link)
  select x.user_id, 'plan_reminder', 'Starting soon: ' || d.title,
         'It starts at ' || to_char(d.starts_at at time zone coalesce(pr.time_zone, 'Asia/Dhaka'), 'FMHH12:MI AM')
           || '. Meet in a public place and tell someone where you are going.',
         '/p/' || d.id
  from due d
  join lateral (
    select d.host_id as user_id
    union
    select j.user_id from public.post_joins j where j.post_id = d.id and j.status <> 'left'
  ) x on true
  join public.profiles pr on pr.id = x.user_id
  where not pr.is_banned;
  get diagnostics v_sent = row_count;
  return v_sent;
end $$;
revoke all on function public.send_plan_reminders() from public, anon, authenticated;

select cron.schedule('plan-reminders', '*/10 * * * *', 'select public.send_plan_reminders()');

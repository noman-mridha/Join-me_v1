-- Three ways to help people find each other and meet again.

-- New notice kinds: a new plan in an activity you follow, and a mutual "meet again".
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array[
  'join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled', 'join_left',
  'plan_cancelled', 'plan_changed', 'join_request', 'join_accepted', 'join_declined', 'waitlist_in',
  'join_removed', 'plan_reminder', 'new_report', 'new_feedback', 'new_plan', 'meet_again'
]::text[]));

-- 1. On "I'm free": how many others are free for each activity, and how many plans are open.
-- Counts only, never who.
create or replace function public.get_free_overview()
returns table (category_id smallint, free_now integer, open_plans integer)
language sql stable security definer set search_path = '' as $$
  select c.id,
    (select count(distinct t.user_id)::int from public.quiet_taps t
       join public.profiles pr on pr.id = t.user_id and not pr.is_banned
      where t.category_id = c.id and t.withdrawn_at is null and t.expires_at > now()
        and t.user_id <> auth.uid()),
    (select count(*)::int from public.posts p
      where p.category_id = c.id and p.status = 'active' and p.ends_at > now()
        and p.host_id <> auth.uid()
        and not public.is_blocked_between(p.host_id, auth.uid()))
  from public.categories c
  where auth.uid() is not null and c.is_system;
$$;
revoke execute on function public.get_free_overview() from public, anon;
grant execute on function public.get_free_overview() to authenticated;

-- 2. Follow an activity to hear about new plans in it, inside the app.
create table public.activity_follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id smallint not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, category_id)
);
create index activity_follows_category on public.activity_follows (category_id);
alter table public.activity_follows enable row level security;
create policy "read own follows" on public.activity_follows for select to authenticated using (user_id = auth.uid());
create policy "add own follows" on public.activity_follows for insert to authenticated with check (user_id = auth.uid());
create policy "remove own follows" on public.activity_follows for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.activity_follows to authenticated;

-- Tell followers about a new plan. At most 3 of these notices a day each, so it never floods.
create or replace function public.notify_new_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_cat text;
begin
  if new.status <> 'active' then return new; end if;
  select coalesce(c.emoji || ' ', '') || c.name into v_cat from public.categories c where c.id = new.category_id;
  insert into public.notifications (user_id, kind, title, body, link)
  select f.user_id, 'new_plan', 'New plan: ' || v_cat, new.title, '/p/' || new.id
  from public.activity_follows f
  join public.profiles pr on pr.id = f.user_id and not pr.is_banned and pr.onboarded_at is not null
  where f.category_id = new.category_id
    and f.user_id <> new.host_id
    and not public.is_blocked_between(f.user_id, new.host_id)
    and (select count(*) from public.notifications n
          where n.user_id = f.user_id and n.kind = 'new_plan' and n.created_at > now() - interval '1 day') < 3;
  return new;
end;
$$;
revoke execute on function public.notify_new_plan() from public, anon, authenticated;
create trigger notify_new_plan after insert on public.posts
  for each row execute function public.notify_new_plan();

-- 3. Meet again: each person says it privately. Only when both say yes are both told.
create table public.meet_again (
  post_id uuid not null references public.posts (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, from_user, to_user),
  check (from_user <> to_user)
);
alter table public.meet_again enable row level security;
-- You only ever see your own answers. Whether the other person said yes is never shown,
-- except through the notice when you both did.
create policy "read own meet again" on public.meet_again for select to authenticated using (from_user = auth.uid());
grant select on public.meet_again to authenticated;

create or replace function public.say_meet_again(p_post_id uuid, p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_mutual boolean;
  v_title text;
  v_me text;
  v_them text;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if p_user_id = v_uid then raise exception 'Not allowed'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Account not ready';
  end if;
  select p.title into v_title from public.posts p
   where p.id = p_post_id and p.status = 'active' and p.ends_at <= now() and coalesce(p.meetup_happened, true);
  if v_title is null then raise exception 'This plan hasn''t happened yet'; end if;
  if not (public.was_in_plan(p_post_id, v_uid) and public.was_in_plan(p_post_id, p_user_id)) then
    raise exception 'You both need to have been in this plan';
  end if;
  if public.is_blocked_between(v_uid, p_user_id) then raise exception 'Not allowed'; end if;

  insert into public.meet_again (post_id, from_user, to_user) values (p_post_id, v_uid, p_user_id)
  on conflict do nothing;
  if not found then return false; end if;

  select exists (select 1 from public.meet_again m
                  where m.post_id = p_post_id and m.from_user = p_user_id and m.to_user = v_uid)
    into v_mutual;
  if v_mutual then
    select first_name into v_me from public.profiles where id = v_uid;
    select first_name into v_them from public.profiles where id = p_user_id;
    insert into public.notifications (user_id, kind, title, body, link) values
      (v_uid, 'meet_again', 'You and ' || coalesce(v_them, 'they') || ' both want to meet again', v_title, '/u/' || p_user_id),
      (p_user_id, 'meet_again', 'You and ' || coalesce(v_me, 'they') || ' both want to meet again', v_title, '/u/' || v_uid);
  end if;
  return v_mutual;
end;
$$;
revoke execute on function public.say_meet_again(uuid, uuid) from public, anon;
grant execute on function public.say_meet_again(uuid, uuid) to authenticated;

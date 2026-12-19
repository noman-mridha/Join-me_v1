-- Join Me: whole database setup in one file.
-- Paste ALL of this into Supabase > SQL Editor > New query, then click Run. Run it only once.
-- It is the same as running migrations/0001 to 0008 and seed.sql in order.

-- ===== migrations/0001_schema.sql =====
-- Enums
create type public.post_mode        as enum ('online','offline');
create type public.post_status      as enum ('active','cancelled');
create type public.join_status      as enum ('joined','confirmed','left');
create type public.match_status     as enum ('pending','confirmed','cancelled');
create type public.match_answer     as enum ('pending','yes','no');
create type public.conversation_kind as enum ('join','quiet_match');
create type public.report_status    as enum ('open','reviewed','actioned');

-- Reference data
create table public.areas (
  id        smallint generated always as identity primary key,
  slug      text unique not null,
  name      text not null,
  lat       double precision not null,
  lng       double precision not null,
  is_active boolean not null default true
);

create table public.categories (
  id               smallint generated always as identity primary key,
  slug             text unique not null,
  name             text not null,
  emoji            text,
  quiet_phrase     text not null,           -- e.g. 'go for a walk'
  supports_online  boolean not null default true,
  supports_offline boolean not null default true,
  is_system        boolean not null default true,   -- false = user-created (phase 2)
  created_by       uuid references auth.users(id),  -- phase 2
  sort_order       smallint not null default 0
);

-- People
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  first_name   text check (first_name is null or char_length(first_name) between 1 and 30),
  bio          text check (char_length(bio) <= 160),
  hobbies      text[] not null default '{}' check (cardinality(hobbies) <= 10),
  avatar_url   text,
  area_id      smallint references public.areas(id),
  is_verified  boolean not null default false,
  is_banned    boolean not null default false,
  onboarded_at timestamptz,
  created_at   timestamptz not null default now()
);

create table public.profile_interests (
  profile_id  uuid references public.profiles(id) on delete cascade,
  category_id smallint references public.categories(id),
  primary key (profile_id, category_id)
);

-- Posts
create table public.posts (
  id              uuid primary key default gen_random_uuid(),
  host_id         uuid not null references public.profiles(id) on delete cascade,
  category_id     smallint not null references public.categories(id),
  group_id        uuid,                       -- reserved for phase 2 groups
  title           text not null check (char_length(title) between 3 and 60),
  mode            public.post_mode not null,
  area_id         smallint references public.areas(id),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  max_people      smallint check (max_people between 2 and 20),
  status          public.post_status not null default 'active',
  meetup_happened boolean,                    -- host answers "Did you meet?"
  created_at      timestamptz not null default now(),
  check (ends_at > starts_at),
  check (mode = 'online' or area_id is not null)
);
create index posts_live_idx on public.posts (ends_at) where status = 'active';
create index posts_host_idx on public.posts (host_id, starts_at desc);

create table public.post_joins (
  post_id    uuid references public.posts(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete cascade,
  status     public.join_status not null default 'joined',
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- Quiet tap
create table public.quiet_matches (
  id              uuid primary key default gen_random_uuid(),
  category_id     smallint not null references public.categories(id),
  area_id         smallint not null references public.areas(id),
  for_date        date not null,
  status          public.match_status not null default 'pending',
  conversation_id uuid,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null
);

create table public.quiet_taps (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  category_id  smallint not null references public.categories(id),
  area_id      smallint not null references public.areas(id),
  for_date     date not null,                 -- Dhaka local date
  match_id     uuid references public.quiet_matches(id) on delete set null,
  withdrawn_at timestamptz,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null
);
create unique index quiet_taps_one_active
  on public.quiet_taps (user_id, category_id, for_date) where withdrawn_at is null;
create index quiet_taps_pool_idx
  on public.quiet_taps (category_id, area_id, for_date) where withdrawn_at is null and match_id is null;

create table public.quiet_match_members (
  match_id    uuid references public.quiet_matches(id) on delete cascade,
  user_id     uuid references public.profiles(id) on delete cascade,
  tap_id      uuid references public.quiet_taps(id) on delete cascade,
  answer      public.match_answer not null default 'pending',
  answered_at timestamptz,
  primary key (match_id, user_id)
);

-- Chat
create table public.conversations (
  id           uuid primary key default gen_random_uuid(),
  kind         public.conversation_kind not null,
  post_id      uuid references public.posts(id) on delete cascade,
  join_user_id uuid references public.profiles(id) on delete cascade,
  match_id     uuid references public.quiet_matches(id) on delete cascade,
  created_at   timestamptz not null default now(),
  unique (post_id, join_user_id)
);

create table public.conversation_members (
  conversation_id uuid references public.conversations(id) on delete cascade,
  user_id         uuid references public.profiles(id) on delete cascade,
  last_read_at    timestamptz,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id              bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.profiles(id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 1000),
  created_at      timestamptz not null default now()
);
create index messages_conv_idx on public.messages (conversation_id, created_at);

-- Safety and signals
create table public.blocks (
  blocker_id uuid references public.profiles(id) on delete cascade,
  blocked_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id               bigint generated always as identity primary key,
  reporter_id      uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  conversation_id  uuid references public.conversations(id) on delete set null,
  message_id       bigint references public.messages(id) on delete set null,
  post_id          uuid references public.posts(id) on delete set null,
  reason           text not null check (reason in ('harassment','spam','unsafe','fake','other')),
  details          text check (char_length(details) <= 500),
  status           public.report_status not null default 'open',
  created_at       timestamptz not null default now()
);

create table public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('join','join_confirmed','quiet_match','match_confirmed','match_cancelled')),
  title      text not null,
  body       text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.activity_events (   -- anonymous: no user ids, ever
  id           bigint generated always as identity primary key,
  verb         text not null check (verb in ('met','planned')),
  category_id  smallint not null references public.categories(id),
  area_id      smallint references public.areas(id),
  mode         public.post_mode not null,
  people_count smallint not null check (people_count >= 2),
  happened_at  timestamptz not null default now()
);

-- Auto-create a profile row when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard rails on new posts
create or replace function public.posts_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles
                 where id = new.host_id and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile before posting';
  end if;
  if new.starts_at < now() - interval '10 minutes'
     or new.starts_at > now() + interval '7 days' then
    raise exception 'Pick a time within the next 7 days';
  end if;
  if new.ends_at > new.starts_at + interval '12 hours' then
    raise exception 'A plan can last at most 12 hours';
  end if;
  if (select count(*) from public.posts
      where host_id = new.host_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can post up to 5 plans a day';
  end if;
  return new;
end $$;
create trigger posts_guard before insert on public.posts
  for each row execute function public.posts_guard();

-- ===== migrations/0002_rls.sql =====
-- Helper checks. security definer avoids policy recursion.
-- is_blocked_between only answers questions about yourself, so it cannot be used to spy on others.
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() in (a, b) and exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create or replace function public.is_conversation_member(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversation_members
                 where conversation_id = c and user_id = auth.uid());
$$;

create or replace function public.can_message(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_conversation_member(c)
    and not exists (select 1 from public.profiles where id = auth.uid() and is_banned)
    and not exists (
      select 1 from public.conversation_members m
      where m.conversation_id = c and m.user_id <> auth.uid()
        and public.is_blocked_between(m.user_id, auth.uid()));
$$;

-- RLS on for every table
alter table public.areas                enable row level security;
alter table public.categories           enable row level security;
alter table public.profiles             enable row level security;
alter table public.profile_interests    enable row level security;
alter table public.posts                enable row level security;
alter table public.post_joins           enable row level security;
alter table public.quiet_matches        enable row level security;
alter table public.quiet_taps           enable row level security;
alter table public.quiet_match_members  enable row level security;
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.blocks               enable row level security;
alter table public.reports              enable row level security;
alter table public.notifications        enable row level security;
alter table public.activity_events      enable row level security;

-- Start from zero, then grant only what the app needs (column-level for updates)
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
-- Column-level inserts, so nobody can set status, created_at or meetup_happened themselves
grant insert (host_id, category_id, title, mode, area_id, starts_at, ends_at, max_people)
  on public.posts to authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;
grant insert (reporter_id, reported_user_id, conversation_id, message_id, post_id, reason, details)
  on public.reports to authenticated;
grant insert on public.blocks, public.profile_interests to authenticated;
grant delete on public.blocks, public.profile_interests to authenticated;
grant update (first_name, bio, hobbies, avatar_url, area_id, onboarded_at)
  on public.profiles to authenticated;
grant update (title, status) on public.posts to authenticated;
grant update (last_read_at) on public.conversation_members to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Reference data
create policy "read areas"      on public.areas           for select to authenticated using (true);
create policy "read categories" on public.categories      for select to authenticated using (true);
create policy "read activity"   on public.activity_events for select to authenticated using (true);

-- Profiles
create policy "read profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or (not is_banned and not public.is_blocked_between(id, auth.uid())));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "read interests" on public.profile_interests for select to authenticated using (true);
create policy "add own interests" on public.profile_interests for insert to authenticated
  with check (profile_id = auth.uid());
create policy "remove own interests" on public.profile_interests for delete to authenticated
  using (profile_id = auth.uid());

-- Posts
create policy "read posts" on public.posts for select to authenticated
  using (host_id = auth.uid() or not public.is_blocked_between(host_id, auth.uid()));
create policy "create own posts" on public.posts for insert to authenticated
  with check (host_id = auth.uid());
create policy "edit own posts" on public.posts for update to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());

-- Joins (writes only via functions)
create policy "read joins" on public.post_joins for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.posts p where p.id = post_joins.post_id and p.host_id = auth.uid()));

-- Chat
create policy "read my conversations" on public.conversations for select to authenticated
  using (public.is_conversation_member(id));
create policy "read chat members" on public.conversation_members for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy "mark chat read" on public.conversation_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "read messages" on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy "send messages" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_message(conversation_id));

-- Quiet tap: you only ever see your own rows
create policy "read own taps" on public.quiet_taps for select to authenticated
  using (user_id = auth.uid());
create policy "read own membership" on public.quiet_match_members for select to authenticated
  using (user_id = auth.uid());
create policy "read my matches" on public.quiet_matches for select to authenticated
  using (exists (select 1 from public.quiet_match_members mm
                 where mm.match_id = quiet_matches.id and mm.user_id = auth.uid()));

-- Safety
create policy "read own blocks" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "block"   on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "unblock" on public.blocks for delete to authenticated using (blocker_id = auth.uid());
create policy "report"  on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "read own reports" on public.reports for select to authenticated using (reporter_id = auth.uid());

-- Notifications
create policy "read own notifications" on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "mark notifications read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Live updates (Realtime respects the policies above)
alter publication supabase_realtime add table public.messages, public.notifications;

-- ===== migrations/0003_functions.sql =====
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

-- ===== migrations/0004_storage.sql =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']);

create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "replace own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
-- Upsert (replacing a photo) also needs to read your own file
create policy "read own avatar" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===== migrations/0005_delete_account.sql =====
-- "Delete my account" removes everything: profile, posts, chats, taps and notifications cascade.
-- The avatar file is removed by the app through the Storage API before this is called.
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ===== migrations/0006_chat_and_fixes.sql =====
-- Join Me: chat screens, blocked list and a few safety fixes found while building steps 5 to 8.

-- Trigger functions are not meant to be called through the API (Security Advisor warning).
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.posts_guard() from public, anon, authenticated;

-- Blocking hides each other's messages both ways, old ones included.
drop policy "read messages" on public.messages;
create policy "read messages" on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id)
         and not public.is_blocked_between(sender_id, auth.uid()));

-- A profile photo must live in the user's own folder of the avatars bucket.
alter table public.profiles add constraint profiles_avatar_own_folder check (
  avatar_url is null
  or avatar_url ~ ('^https?://[^/?#]+/storage/v1/object/public/avatars/' || id::text || '/avatar\.jpg(\?v=[0-9]+)?$'));

-- Chats list: one row per chat, newest first. Chats with someone you blocked (or who blocked you) are hidden.
create or replace function public.get_my_chats()
returns table (id uuid, kind public.conversation_kind, title text, emoji text,
               names text, last_body text, last_at timestamptz, unread boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.kind,
         case when c.kind = 'join' then p.title else 'Free to ' || qc.quiet_phrase end,
         coalesce(pc.emoji, qc.emoji),
         (select string_agg(coalesce(pr.first_name, 'Someone'), ', ' order by pr.first_name)
            from public.conversation_members o
            join public.profiles pr on pr.id = o.user_id
           where o.conversation_id = c.id and o.user_id <> auth.uid()),
         lm.body, lm.created_at,
         exists (select 1 from public.messages x
                  where x.conversation_id = c.id and x.sender_id <> auth.uid()
                    and x.created_at > coalesce(me.last_read_at, '-infinity'::timestamptz))
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  left join public.posts p on p.id = c.post_id
  left join public.categories pc on pc.id = p.category_id
  left join public.quiet_matches qm on qm.id = c.match_id
  left join public.categories qc on qc.id = qm.category_id
  left join lateral (select x.body, x.created_at from public.messages x
                      where x.conversation_id = c.id
                      order by x.created_at desc limit 1) lm on true
  where me.user_id = auth.uid()
    and not exists (select 1 from public.conversation_members o
                     where o.conversation_id = c.id and o.user_id <> auth.uid()
                       and public.is_blocked_between(o.user_id, auth.uid()))
  order by coalesce(lm.created_at, c.created_at) desc;
$$;

-- One chat's header: title, time, area, the other members' first names and what I may do.
create or replace function public.get_chat(p_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', c.id,
    'kind', c.kind,
    'title', case when c.kind = 'join' then p.title else 'Free to ' || qc.quiet_phrase || ' tonight' end,
    'emoji', coalesce(pc.emoji, qc.emoji),
    'mode', coalesce(p.mode, 'offline'),
    'starts_at', p.starts_at,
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

-- "Blocked people" on /me. Blocked profiles are hidden by RLS, so this returns only first names of people I blocked.
create or replace function public.get_my_blocks()
returns table (user_id uuid, first_name text, blocked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.blocked_id, pr.first_name, b.created_at
  from public.blocks b join public.profiles pr on pr.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

revoke execute on function public.get_my_chats(), public.get_chat(uuid), public.get_my_blocks() from public, anon;
grant execute on function public.get_my_chats(), public.get_chat(uuid), public.get_my_blocks() to authenticated;

-- ===== migrations/0007_guest_browsing.sql =====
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

-- ===== migrations/0008_connected_events.sql =====
-- Join Me: the home strip also shows real connections ("2 people connected to play chess").
-- Each new join adds one anonymous event: category, online/offline and head count only. No user ids, no area.

alter table public.activity_events drop constraint activity_events_verb_check;
alter table public.activity_events add constraint activity_events_verb_check
  check (verb in ('met', 'planned', 'connected'));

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
    -- Anonymous "2 people connected to play chess" line for the home strip: no ids, no area.
    insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    values ('connected', v_post.category_id, null, v_post.mode, v_count + 2);
  end if;
  return v_conv;
end $$;

-- Real joins from the last 7 days, so the strip isn't empty right after this change.
insert into public.activity_events (verb, category_id, area_id, mode, people_count, happened_at)
select 'connected', p.category_id, null, p.mode, count(*) + 1, max(j.created_at)
from public.post_joins j join public.posts p on p.id = j.post_id
where j.status <> 'left' and j.created_at > now() - interval '7 days'
group by p.id, p.category_id, p.mode;

-- ===== seed.sql =====
insert into public.categories (slug, name, emoji, quiet_phrase, supports_online, supports_offline, sort_order) values
 ('chess','Chess','♟️','play chess', true, true, 1),
 ('ludo','Ludo','🎲','play ludo', true, true, 2),
 ('cricket','Cricket','🏏','play cricket', false, true, 3),
 ('walks','Walks','🚶','go for a walk', false, true, 4),
 ('coffee','Coffee','☕','get tea or coffee', false, true, 5),
 ('online-games','Online games','🎮','play online games', true, false, 6),
 ('board-games','Board games','🧩','play board games', true, true, 7),
 ('just-talking','Just talking','💬','just talk', true, true, 8);

-- Approximate centre points. Edit names or add areas any time.
insert into public.areas (slug, name, lat, lng) values
 ('dhanmondi','Dhanmondi',23.7461,90.3742),
 ('mirpur','Mirpur',23.8223,90.3654),
 ('mohammadpur','Mohammadpur',23.7662,90.3589),
 ('gulshan','Gulshan',23.7925,90.4078),
 ('banani','Banani',23.7937,90.4066),
 ('uttara','Uttara',23.8759,90.3795),
 ('bashundhara','Bashundhara',23.8193,90.4526),
 ('motijheel','Motijheel',23.7330,90.4172),
 ('old-dhaka','Old Dhaka',23.7104,90.4074),
 ('badda','Badda',23.7806,90.4261);

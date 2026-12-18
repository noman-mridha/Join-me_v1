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

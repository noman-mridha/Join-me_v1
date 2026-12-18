# Join Me: phase one plan

Product scope for phase one
Phase one is a mobile-first web app (visitors can browse the feed and quiet tap screen; any action opens a log-in pop-up; sign-in is by phone number code once an SMS provider is set up, with email code as backup) for about ten friends in one Dhaka neighborhood, built around one loop: see an activity, tap Join, chat, meet in public. The guiding idea is “it’s we, not I”, so there are no likes, followers or public counts of popularity.
In scope
Feature	What it does in phase one
Sign up	Email magic link or phone OTP, then first name, area and interests. Under one minute.
Home feed	Live posts only, nearest area first, eight category chips, Online/Offline switch.
Social-proof strip	Anonymous lines built only from real confirmed meetups. Friendly empty message when there are none.
Create post	Category, title (max 60 characters), online or offline, area, time. Five taps.
Join and chat	One chat per join, quick replies, Report and Block, public-place banner for offline posts.
Profile	Photo, first name, bio, interest tags, Verified tag, meetups hosted count, history list.
Quiet tap	Anonymous “I’m free for X tonight” signal. Match at 2+ people in an area, reveal only when all say yes.
Expiry	A post leaves the feed when its time passes and stays on the poster’s profile as history.
Out of scope (planned for later, but the database is ready for it)
• User-created categories and groups
• Native app, push notifications to closed phones (phase one uses in-app notifications plus optional browser notifications)
• Automatic ID verification (phase one: you mark friends Verified by hand in Supabase)
• Payments, maps, live location (live location is never planned)
Product principles
• Activities, not people. Cards lead with the activity, not a face.
• Privacy by default. Only first name and area are ever shown. Never full name, address or live location.
• Gentle for shy people. Quick replies, quiet tap, no visible rejection.
• Safety first. Public-place nudges, report and block on every chat.
Tech stack and architecture
Join Me is one Next.js app on Vercel talking to one Supabase project, with all privacy rules enforced inside the database so a bug in the app cannot leak data. There is no separate backend server to run.
Layer	Choice	Why
Framework	Next.js (latest, App Router), TypeScript strict mode	Pages, server code and API in one project
Styling	Tailwind CSS (v4, CSS-first config)	Fast, consistent mobile UI
Database	Supabase Postgres	Real SQL, row level security, free tier fits 10 users easily
Auth	Supabase Auth, 6-digit email code (OTP)	Free and works in any phone browser. Phone SMS OTP can be added later with a paid SMS provider.
Live updates	Supabase Realtime (Postgres changes)	Chat messages and notifications appear instantly
Files	Supabase Storage, avatars bucket	Profile photos, each user writes only to their own folder
Server logic	Postgres functions (RPC) for feed, join, quiet tap	Matching and reveal happen atomically and privately in the database
Supabase in Next.js	@supabase/ssr package	Correct cookie-based sessions for App Router
Validation	zod	Checks every form before it reaches the database
Hosting	Vercel, function region Singapore (sin1)	Free, closest region to Dhaka, deploys on every git push
Email delivery	Resend (free tier) as custom SMTP in Supabase	Supabase’s built-in email sender is limited to a few emails per hour, which is too few even for a test group
How a request flows
1.  The phone opens the Vercel link. A middleware.ts file (renamed proxy.ts in Next.js 16 and newer) refreshes the Supabase session cookie and sends signed-out users to /login.
2.  Pages are React Server Components. They read data on the server with the user’s own session, so row level security always applies.
3.  Buttons such as Join, Post and Quiet tap call Next.js Server Actions, which validate input with zod, then call a Supabase table insert or a Postgres function.
4.  Chat and notification screens are small Client Components that subscribe to Supabase Realtime for new rows.
5.  Postgres functions marked security definer do the sensitive work (counting quiet taps, revealing names) without ever letting a user read other people’s raw rows.
Keys and environment variables
• NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (older projects call it the anon key) go in .env.local and in Vercel settings.
• The secret key (older name: service_role) is never used in phase one app code. You only use the Supabase dashboard for admin tasks like marking someone Verified.
Folder structure
The project uses route groups so signed-out pages and the main app share no layout, and keeps all database code in lib/supabase and supabase/migrations.
join-me/
├─ PLAN.md                      # this document
├─ CLAUDE.md                    # short rules for Claude Code (Prompt 0 creates it)
├─ middleware.ts                # or proxy.ts on Next.js 16+: session refresh + auth redirect
├─ app/
│  ├─ layout.tsx                # fonts, viewport, theme colour, manifest
│  ├─ globals.css               # Tailwind v4 + design tokens
│  ├─ manifest.ts               # "Add to Home Screen" support
│  ├─ (auth)/
│  │  ├─ login/page.tsx         # email -> 6-digit code
│  │  └─ onboarding/page.tsx    # first name, area, interests, 18+ and safety pledge
│  └─ (app)/
│     ├─ layout.tsx             # top bar + bottom tab bar
│     ├─ page.tsx               # Home feed
│     ├─ new/page.tsx           # Create post
│     ├─ quiet/page.tsx         # Quiet tap
│     ├─ quiet/match/[id]/page.tsx  # "3 people nearby want to walk. Want to meet?"
│     ├─ chats/page.tsx         # list of my chats
│     ├─ chats/[id]/page.tsx    # one chat
│     ├─ notifications/page.tsx
│     ├─ u/[id]/page.tsx        # someone's profile
│     └─ me/page.tsx            # my profile + edit
├─ components/
│  ├─ feed/        PostCard, CategoryChips, ModeToggle, AreaPicker, SocialProofStrip
│  ├─ chat/        MessageList, Composer, QuickReplies, SafetyBanner, ChatMenu
│  ├─ quiet/       QuietTapGrid, MatchPrompt
│  ├─ profile/     ProfileHeader, InterestTags, HistoryList, VerifiedBadge
│  └─ ui/          Button, Sheet, Avatar, Chip, EmptyState, Toast
├─ lib/
│  ├─ supabase/    server.ts, client.ts, middleware.ts
│  ├─ actions/     posts.ts, joins.ts, chat.ts, quiet.ts, profile.ts, safety.ts
│  ├─ validation.ts            # zod schemas
│  ├─ time.ts                  # Asia/Dhaka formatting ("Tonight 7 PM")
│  └─ constants.ts             # categories, quick replies, limits
├─ types/database.ts            # generated by `supabase gen types`
└─ supabase/
   ├─ migrations/
   │  ├─ 0001_schema.sql
   │  ├─ 0002_rls.sql
   │  ├─ 0003_functions.sql
   │  └─ 0004_storage.sql
   └─ seed.sql                  # 8 categories + Dhaka areas
Database schema
The database has 16 tables in four groups: places and categories, people, posts and chat, and quiet tap, plus safety tables. Full names, phone numbers and emails never enter these tables; they stay inside Supabase Auth, which other users cannot read.
Group	Tables	Notes
Reference	areas, categories	Categories have is_system and created_by, and posts have a reserved group_id, so user-made categories and groups can be added later without a rewrite
People	profiles, profile_interests	Profile row is created automatically at sign-up. is_verified can only be changed by you in the dashboard
Posts and chat	posts, post_joins, conversations, conversation_members, messages	One conversation per (post, joiner). A post is “live” while ends_at is in the future, so no timer job is needed
Quiet tap	quiet_taps, quiet_matches, quiet_match_members	Users can read only their own taps and their own membership row
Safety and signals	blocks, reports, notifications, activity_events	activity_events holds no user ids, so the social-proof strip is anonymous by design
Migration 0001_schema.sql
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
Seed data seed.sql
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
Security rules (RLS) and server functions
Every table has row level security on, signed-out visitors can read nothing, and anything sensitive (joining, quiet tap counting, revealing names) happens inside Postgres functions that check auth.uid() themselves. In plain words: even if someone opens the browser console and talks to Supabase directly, they can only see and do what these rules allow.
What each person can do
Table	Read	Write
areas, categories, activity_events	Any signed-in user	Nobody (dashboard only)
profiles	Signed-in users, except banned or blocked people	Own row, safe columns only. Never is_verified or is_banned
posts	Signed-in users, except posts from blocked people	Create own, edit own title or cancel
post_joins	Own joins, and joins on posts you host	Only through join_post() and confirm_join()
conversations, conversation_members, messages	Only chats you are a member of	Send messages only in your chats and only if nobody blocked anybody
quiet_taps, quiet_match_members	Only your own rows	Only through quiet_tap() and respond_quiet_match()
quiet_matches	Only matches you are in	Only through functions
blocks, reports	Only your own	Create your own; remove your own blocks
notifications	Only your own	Mark your own as read
Migration 0002_rls.sql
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
grant insert on public.posts, public.messages, public.blocks,
                public.reports, public.profile_interests to authenticated;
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
How quiet tap works, step by step
1.  A user taps “I’m free to walk tonight”. quiet_tap() saves a private tap for today (Dhaka date), valid until 2 AM.
2.  Inside a lock, it counts unmatched taps for the same category and area today, skipping banned users and anyone who blocked or was blocked by the tapper.
3.  With 2 or more taps (up to 4), it creates a match and sends each person: “Three people nearby want to go for a walk tonight. Want to meet?” No names are attached.
4.  Each person answers on the match screen. Nobody can see who answered what.
5.  If everyone says yes, a group chat opens and only then can members see each other’s first names.
6.  If anyone says no, the match is cancelled. The person who declined has their tap withdrawn. The others hear only “This group didn’t come together this time” and their taps go back into the pool.
Migration 0003_functions.sql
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
  perform pg_advisory_xact_lock(hashtext(p_category_id || ':' || p_area_id || ':' || v_today));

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
Migration 0004_storage.sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']);

create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "replace own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
Phase one simplifications to know about: a new tapper does not join a match that is already waiting for answers, and a match of three where one says no is cancelled for everyone, exactly as the brief asks. Phase two could let the yes-sayers continue when two or more remain.
Screens and components
All screens are designed for a 360 to 430 px wide phone first, with a bottom tab bar (Home, Quiet, + Post, Chats, Me) and thumb-sized targets of at least 44 px. Desktop simply shows the same column centred.
Design system
• Feel: modern, calm, trustworthy. Pure white background, a warm blue (#2E64D9, WCAG AA with white text) for Join and primary buttons, soft blue tint (#EEF4FF) for chips and selected states, near-black text, grey secondary text, rounded 16 px cards. (Changed from off-white and marigold at the owner's request.)
• Type: a clear sans-serif with Bangla support such as Hind Siliguri or Noto Sans Bengali via next/font, so Bangla names render correctly. Base size 16 px so phones do not zoom on inputs.
• Every list has a kind empty state, every button shows a loading state, every error is a plain sentence (“This plan is full”), never a code.
• Respect the notch: use env(safe-area-inset-bottom) padding on the tab bar.
• Times always shown in Dhaka time in friendly words: “Tonight 7:00 PM”, “Tomorrow 5:30 PM”, “Fri 4 PM”.
Screen by screen
1.  Login (/login). Email field, “Send code” button, then a 6-digit code field with autofill (autocomplete="one-time-code"). One sentence on what Join Me is.
2.  Onboarding (/onboarding). One screen: first name, area picker, tap to pick interests from the 8 categories, “I am 18 or older” checkbox, and a short safety pledge (“I’ll meet in public places and treat people kindly”). Photo and bio are optional and can be added later. Target under 60 seconds.
3.  Home feed (/).
    ◦ Top bar: “Join Me” wordmark, area picker (defaults to the user’s area, saved in a cookie when changed), small avatar linking to /me.
    ◦ SocialProofStrip: slim, slowly scrolling line built from activity_events in the last 7 days, for example “3 people just met for chess in Dhanmondi” or “2 people planned a walk in Mirpur”. With no events it shows: “Be the first to meet someone this week 👋”. It pauses when the user has reduced-motion turned on.
    ◦ Filter row: horizontally scrolling chips “All” plus the 8 categories, and an Online / Offline / Both switch. Filters live in the URL (?c=chess&m=offline) so the back button works.
    ◦ PostCard: category emoji, title in large text, host first name with Verified tag, area (or “Online”), friendly time, “4 joined”, and a full-width Join button. After joining the button becomes “Open chat”. Your own posts show “Your plan” and the number joined.
    ◦ Host prompt: if you hosted a plan whose time has passed and you have not answered, a small card asks “Did you meet for chess?” with Yes and No (calls mark_meetup).
    ◦ Empty feed: “No plans nearby yet. Start one, or try a quiet tap.” with both buttons.
4.  Create post (/new). Step-free single screen: category grid (8 big tiles), title field with a suggested placeholder per category (“Chess at the tea stall”), Online/Offline toggle (hidden when the category supports only one), area picker (offline only), time chips “In 1 hour”, “Tonight 7 PM”, “Tomorrow evening” plus a custom picker, optional “Max people”. Defaults: duration 2 hours, area = your area. Post button returns to the feed with the new card at the top.
5.  Chats list (/chats). Each row: post title or quiet-match activity, other person’s first name (or group names), last message, unread dot.
6.  Chat (/chats/[id]).
    ◦ Header: post title, time, area. For offline plans, a dismissible gentle banner: “Meet in a public place like a park, tea stall or café. Tell a friend where you’re going.”
    ◦ Quick replies above the keyboard: “Hi, I’d love to join!”, “What time works?”, “Where exactly?”, “See you there!”, “Sorry, I can’t make it”. Tapping sends instantly.
    ◦ Host sees a “Confirm plan” button for a joiner who has not been confirmed (calls confirm_join).
    ◦ Menu (three dots): View profile, Report, Block. Report opens a sheet with reasons (harassment, spam, feels unsafe, fake profile, other) and an optional note. Block asks once, then hides the chat and their posts.
    ◦ New messages arrive live through Supabase Realtime. Composer stays above the phone keyboard.
7.  Quiet tap (/quiet). Heading: “Free tonight? Tap quietly.” Sub-text: “Nobody sees your name. We only count. If 2 or more people nearby tap the same thing, we’ll ask if you want to meet.” A grid of 8 large soft tiles, for example “I’m free to walk tonight”. A tapped tile shows “Waiting quietly…” with an Undo link. Area defaults to the user’s area.
8.  Quiet match (/quiet/match/[id]). Large friendly card: “Three people nearby want to go for a walk tonight.” Two big buttons: “Yes, I’d like to meet” and “Not this time”. Small print: “Names stay hidden until everyone says yes. If anyone says no, nobody is told who.” After answering yes: “Waiting for the others…”. When confirmed: button “Open group chat”.
9.  Notifications (/notifications). Simple list from the notifications table, live updates, unread count badge on the tab bar. Optionally ask permission for browser notifications and show one when a new row arrives while the app is open.
10.  Profile (/u/[id] and /me). Photo, first name, Verified tag, area, bio, interest chips and hobby tags, “12 meetups hosted”, and a history list: “Played chess · 4 people joined · last Friday”. /me adds Edit profile, Blocked people, Sign out, and “Delete my account”.
Data loading pattern
• Read data in Server Components with the server Supabase client. Call RPC functions for feed, history and match data.
• Write data with Server Actions in lib/actions/*, then revalidatePath the affected page.
• Use Client Components only for: chat messages (Realtime), notifications badge (Realtime), area picker, quick replies, and optimistic Join button.
Safety and privacy rules
These rules are not optional; every prompt below tells Claude Code to follow them, and you should check them yourself before inviting friends.
Privacy
• Show only first name and area. Never collect full name, exact address, date of birth or live location. Email lives only in Supabase Auth.
• Never show a list of who did a quiet tap or who declined a match, not even to you in the app.
• Posts show an area name, never a pin or map. The meeting spot is agreed in chat.
• Avatar photos are in a public bucket under a random user id. That is acceptable for a 10-person test; phase two can switch to signed URLs.
• “Delete my account” removes everything. Add this function in a fifth migration:
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();   -- cascades to profile, posts, chats
$$;
grant execute on function public.delete_my_account() to authenticated;
Safety
• Every chat has Report and Block. Blocking hides each other’s posts and profiles and stops messages both ways, enforced by the database.
• Offline chats always show the public-place banner. The create screen suggests public spots in placeholders.
• 18+ checkbox and safety pledge at onboarding.
• Limits: 5 posts a day, 5 quiet taps a day, messages up to 1,000 characters, titles up to 60.
• You are the moderator in phase one. Check the reports table in the Supabase dashboard daily. To remove someone, set is_banned = true on their profile; they disappear from feeds and cannot post, join or message.
• To verify a friend you know in person, set is_verified = true in the dashboard. Only you can do this.
Security checklist before sharing the link
[ ] Supabase Security Advisor (Database → Advisors) shows no RLS warnings
[ ] Signed out, visiting any page redirects to /login
[ ] With two test accounts, account B cannot read A’s chats, quiet taps or notifications
[ ] After A blocks B, B no longer sees A’s posts and cannot message A
[ ] Custom SMTP (Resend) is set up so sign-in codes arrive reliably
[ ] Secret / service_role key does not appear anywhere in the code (git grep service_role returns nothing)

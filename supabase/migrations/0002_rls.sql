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

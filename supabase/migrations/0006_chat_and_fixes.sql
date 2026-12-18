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

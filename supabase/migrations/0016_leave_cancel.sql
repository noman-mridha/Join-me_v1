-- Leave a plan, and cancel one as the host. Everyone affected gets a notification.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled'));

-- Someone who left a plan can't message in its chat, and nobody can message them there,
-- until they join again.
create or replace function public.can_message(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_conversation_member(c)
    and not exists (select 1 from public.profiles where id = auth.uid() and is_banned)
    and not exists (
      select 1 from public.conversation_members m
      where m.conversation_id = c and m.user_id <> auth.uid()
        and public.is_blocked_between(m.user_id, auth.uid()))
    and not exists (
      select 1 from public.conversations cv
      join public.post_joins j on j.post_id = cv.post_id and j.user_id = cv.join_user_id
      where cv.id = c and cv.kind = 'join' and j.status = 'left');
$$;

-- Leave a plan you joined. The host is told. You can join again while the plan is open.
create function public.leave_post(p_post_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_name text;
  v_conv uuid;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  select * into v_post from public.posts where id = p_post_id;
  if not found then raise exception 'This plan is no longer open'; end if;
  update public.post_joins set status = 'left'
   where post_id = p_post_id and user_id = v_uid and status <> 'left';
  if not found then raise exception 'You are not in this plan'; end if;
  if v_post.status = 'active' and v_post.ends_at > now() then
    select first_name into v_name from public.profiles where id = v_uid;
    select id into v_conv from public.conversations where post_id = p_post_id and join_user_id = v_uid;
    insert into public.notifications (user_id, kind, title, body, link)
    values (v_post.host_id, 'join_left', coalesce(v_name, 'Someone') || ' left your plan', v_post.title,
            case when v_conv is null then null else '/chats/' || v_conv end);
  end if;
end $$;
revoke execute on function public.leave_post(uuid) from public, anon;
grant execute on function public.leave_post(uuid) to authenticated;

-- Cancel your own plan. Everyone still in it is told, with your note if you add one.
create function public.cancel_post(p_post_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if char_length(v_note) > 200 then raise exception 'Keep the note under 200 characters.'; end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> v_uid then raise exception 'Only the host can cancel this plan.'; end if;
  if v_post.status <> 'active' then raise exception 'This plan is already cancelled.'; end if;
  if v_post.ends_at <= now() then raise exception 'This plan has already ended.'; end if;
  update public.posts set status = 'cancelled' where id = p_post_id;
  insert into public.notifications (user_id, kind, title, body, link)
  select j.user_id, 'plan_cancelled', 'Plan cancelled: ' || v_post.title,
         coalesce(v_note, 'The host cancelled this plan.'),
         case when c.id is null then null else '/chats/' || c.id end
  from public.post_joins j
  left join public.conversations c on c.post_id = j.post_id and c.join_user_id = j.user_id
  where j.post_id = p_post_id and j.status <> 'left';
end $$;
revoke execute on function public.cancel_post(uuid, text) from public, anon;
grant execute on function public.cancel_post(uuid, text) to authenticated;

-- The chat knows whether the plan was cancelled or has ended.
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
    'game', p.game_name,
    'post_status', p.status,
    'post_over', (p.ends_at <= now()),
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

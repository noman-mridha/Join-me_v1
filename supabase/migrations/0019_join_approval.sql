-- Hosts can choose to approve each person before they join a plan.
-- A request waits in join_requests; only an accepted request becomes a join, so every
-- existing count, chat and notice keeps working as it is.

alter table public.posts add column needs_approval boolean not null default false;
grant insert (needs_approval) on public.posts to authenticated;

create table public.join_requests (
  post_id     uuid not null references public.posts(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at  timestamptz not null default now(),
  answered_at timestamptz,
  primary key (post_id, user_id)
);
alter table public.join_requests enable row level security;
-- You see your own requests; a host sees requests for their plans. Writes only through functions.
create policy "read join requests" on public.join_requests for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.posts p where p.id = join_requests.post_id and p.host_id = auth.uid()));
grant select on public.join_requests to authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined'));

-- Adds someone to a plan: the join, their chat with the host, the host's notice and the
-- anonymous strip line. Used by join_post and when a host accepts a request.
create function public.add_join(p_post public.posts, p_uid uuid, p_name text, p_notify_host boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
  v_conv uuid;
begin
  select count(*) into v_count from public.post_joins
   where post_id = p_post.id and status <> 'left' and user_id <> p_uid;
  if p_post.max_people is not null and v_count + 1 >= p_post.max_people then
    raise exception 'This plan is full';
  end if;

  insert into public.post_joins (post_id, user_id) values (p_post.id, p_uid)
  on conflict (post_id, user_id) do update set status = 'joined'
    where public.post_joins.status = 'left';

  insert into public.conversations (kind, post_id, join_user_id)
  values ('join', p_post.id, p_uid)
  on conflict (post_id, join_user_id) do nothing
  returning id into v_conv;

  if v_conv is null then
    select id into v_conv from public.conversations
     where post_id = p_post.id and join_user_id = p_uid;
  else
    insert into public.conversation_members (conversation_id, user_id)
    values (v_conv, p_post.host_id), (v_conv, p_uid);
    if p_notify_host then
      insert into public.notifications (user_id, kind, title, body, link)
      values (p_post.host_id, 'join', p_name || ' wants to join', p_post.title, '/chats/' || v_conv);
    end if;
    insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    values ('connected', p_post.category_id, null, p_post.mode, v_count + 2);
  end if;
  return v_conv;
end $$;
revoke all on function public.add_join(public.posts, uuid, text, boolean) from public, anon, authenticated;

-- Join a plan. Returns the chat, or null when the host approves people first and the
-- request is now waiting.
create or replace function public.join_post(p_post_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_name text;
  v_req text;
  v_count int;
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

  -- Already in (or accepted before): go straight to the chat.
  if v_post.needs_approval and not exists (
       select 1 from public.post_joins where post_id = p_post_id and user_id = v_uid and status <> 'left') then
    select status into v_req from public.join_requests where post_id = p_post_id and user_id = v_uid;
    if v_req = 'declined' then raise exception 'The host has already answered your request'; end if;
    if v_req = 'pending' then return null; end if;
    if v_req is null or v_req = 'accepted' then
      if v_req is null then
        select count(*) into v_count from public.post_joins where post_id = p_post_id and status <> 'left';
        if v_post.max_people is not null and v_count + 1 >= v_post.max_people then
          raise exception 'This plan is full';
        end if;
        insert into public.join_requests (post_id, user_id) values (p_post_id, v_uid);
        insert into public.notifications (user_id, kind, title, body, link)
        values (v_post.host_id, 'join_request', v_name || ' asked to join', v_post.title, '/p/' || p_post_id);
        return null;
      end if;
    end if;
  end if;

  return public.add_join(v_post, v_uid, v_name, true);
end $$;

-- The host accepts or declines a waiting request. Accepting adds them and opens the chat.
create function public.answer_join_request(p_post_id uuid, p_user_id uuid, p_accept boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_post public.posts;
  v_name text;
  v_conv uuid;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> auth.uid() then raise exception 'Only the host can answer'; end if;
  if not exists (select 1 from public.join_requests
                  where post_id = p_post_id and user_id = p_user_id and status = 'pending') then
    raise exception 'This request was already answered';
  end if;

  if not p_accept then
    update public.join_requests set status = 'declined', answered_at = now()
     where post_id = p_post_id and user_id = p_user_id;
    insert into public.notifications (user_id, kind, title, body, link)
    values (p_user_id, 'join_declined', 'The host can''t take you on this plan', v_post.title, '/');
    return null;
  end if;

  if v_post.status <> 'active' or v_post.ends_at <= now() then raise exception 'This plan is no longer open'; end if;
  if public.is_blocked_between(v_post.host_id, p_user_id) then raise exception 'You can''t add this person'; end if;
  select first_name into v_name from public.profiles where id = p_user_id and not is_banned;
  if v_name is null then raise exception 'This person can''t join now'; end if;

  v_conv := public.add_join(v_post, p_user_id, v_name, false);
  update public.join_requests set status = 'accepted', answered_at = now()
   where post_id = p_post_id and user_id = p_user_id;
  insert into public.notifications (user_id, kind, title, body, link)
  values (p_user_id, 'join_accepted', 'You''re in! The host accepted you', v_post.title, '/chats/' || v_conv);
  return v_conv;
end $$;
revoke execute on function public.answer_join_request(uuid, uuid, boolean) from public, anon;
grant execute on function public.answer_join_request(uuid, uuid, boolean) to authenticated;

-- Take back your own waiting request.
create function public.cancel_join_request(p_post_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.join_requests
   where post_id = p_post_id and user_id = auth.uid() and status = 'pending';
$$;
revoke execute on function public.cancel_join_request(uuid) from public, anon;
grant execute on function public.cancel_join_request(uuid) to authenticated;

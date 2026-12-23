-- A waiting list for full plans. When someone leaves, the first person waiting gets the
-- spot (or, on plans where the host approves people, a request the host can answer).

create table public.waitlist (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index waitlist_order_idx on public.waitlist (post_id, created_at);
alter table public.waitlist enable row level security;
-- You see your own place; the host sees who is waiting. Writes only through functions.
create policy "read waitlist" on public.waitlist for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.posts p where p.id = waitlist.post_id and p.host_id = auth.uid()));
revoke all on public.waitlist from anon;
revoke insert, update, delete, truncate, references, trigger on public.waitlist from authenticated;
grant select on public.waitlist to authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined', 'waitlist_in'));

-- Put yourself on the waiting list of a full plan.
create function public.join_waitlist(p_post_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_count int;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  select * into v_post from public.posts where id = p_post_id;
  if not found or v_post.status <> 'active' or v_post.ends_at <= now()
     or public.is_blocked_between(v_post.host_id, v_uid) then
    raise exception 'This plan is no longer open';
  end if;
  if v_post.host_id = v_uid then raise exception 'This is your own plan'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Finish your profile first';
  end if;
  if exists (select 1 from public.post_joins where post_id = p_post_id and user_id = v_uid and status <> 'left') then
    raise exception 'You are already in this plan';
  end if;
  if exists (select 1 from public.join_requests where post_id = p_post_id and user_id = v_uid and status = 'declined') then
    raise exception 'The host has already answered your request';
  end if;
  select count(*) into v_count from public.post_joins where post_id = p_post_id and status <> 'left';
  if v_post.max_people is null or v_count + 1 < v_post.max_people then
    raise exception 'There is space now. Tap Join.';
  end if;
  insert into public.waitlist (post_id, user_id) values (p_post_id, v_uid) on conflict do nothing;
end $$;
revoke execute on function public.join_waitlist(uuid) from public, anon;
grant execute on function public.join_waitlist(uuid) to authenticated;

create function public.leave_waitlist(p_post_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.waitlist where post_id = p_post_id and user_id = auth.uid();
$$;
revoke execute on function public.leave_waitlist(uuid) from public, anon;
grant execute on function public.leave_waitlist(uuid) to authenticated;

-- Give a freed spot to the first person waiting who can still take it.
create function public.promote_waitlist(p_post_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_post public.posts;
  w record;
  v_name text;
  v_conv uuid;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.status <> 'active' or v_post.ends_at <= now() then return; end if;
  for w in select user_id from public.waitlist where post_id = p_post_id order by created_at loop
    delete from public.waitlist where post_id = p_post_id and user_id = w.user_id;
    select first_name into v_name from public.profiles
     where id = w.user_id and onboarded_at is not null and not is_banned;
    continue when v_name is null or public.is_blocked_between(v_post.host_id, w.user_id)
      or exists (select 1 from public.post_joins where post_id = p_post_id and user_id = w.user_id and status <> 'left');

    if v_post.needs_approval then
      continue when exists (select 1 from public.join_requests where post_id = p_post_id and user_id = w.user_id);
      insert into public.join_requests (post_id, user_id) values (p_post_id, w.user_id);
      insert into public.notifications (user_id, kind, title, body, link) values
        (v_post.host_id, 'join_request', v_name || ' asked to join', v_post.title, '/p/' || p_post_id),
        (w.user_id, 'waitlist_in', 'A spot opened. Your request went to the host', v_post.title, '/p/' || p_post_id);
      return;
    end if;

    begin
      v_conv := public.add_join(v_post, w.user_id, v_name, true);
    exception when others then
      return; -- still full: leave the rest of the list waiting
    end;
    insert into public.notifications (user_id, kind, title, body, link)
    values (w.user_id, 'waitlist_in', 'A spot opened. You''re in!', v_post.title, '/chats/' || v_conv);
    return;
  end loop;
end $$;
revoke all on function public.promote_waitlist(uuid) from public, anon, authenticated;

-- Leaving a plan now hands the spot to the waiting list.
create or replace function public.leave_post(p_post_id uuid)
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
    perform public.promote_waitlist(p_post_id);
  end if;
end $$;

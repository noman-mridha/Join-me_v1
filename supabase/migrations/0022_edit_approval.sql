-- The host can turn "approve each person" on or off after posting.
-- Turning it off clears waiting requests and tells those people they can join now.
create function public.set_post_approval(p_post_id uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_post public.posts;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> auth.uid() then raise exception 'Only the host can change this plan.'; end if;
  if v_post.status <> 'active' or v_post.ends_at <= now() then raise exception 'This plan is no longer open.'; end if;
  if v_post.needs_approval = p_on then return; end if;
  update public.posts set needs_approval = p_on where id = p_post_id;
  if not p_on then
    insert into public.notifications (user_id, kind, title, body, link)
    select r.user_id, 'plan_changed', 'You can join now: ' || v_post.title,
           'The host no longer approves each person. Open the plan and tap Join.', '/p/' || p_post_id
    from public.join_requests r
    where r.post_id = p_post_id and r.status = 'pending';
    delete from public.join_requests where post_id = p_post_id and status = 'pending';
  end if;
end $$;
revoke execute on function public.set_post_approval(uuid, boolean) from public, anon;
grant execute on function public.set_post_approval(uuid, boolean) to authenticated;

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
  -- Someone the host declined stays out, even if the host later stops approving people.
  if exists (select 1 from public.join_requests where post_id = p_post_id and user_id = v_uid and status = 'declined')
     and not exists (select 1 from public.post_joins where post_id = p_post_id and user_id = v_uid and status <> 'left') then
    raise exception 'The host has already answered your request';
  end if;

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

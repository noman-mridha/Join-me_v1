-- The host's notice when someone joins directly now says they joined, not that they want to.
create or replace function public.add_join(p_post public.posts, p_uid uuid, p_name text, p_notify_host boolean)
returns uuid
language plpgsql security definer set search_path = '' as $function$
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
      values (p_post.host_id, 'join', p_name || ' joined your plan', p_post.title, '/chats/' || v_conv);
    end if;
    insert into public.activity_events (verb, category_id, area_id, mode, people_count)
    values ('connected', p_post.category_id, null, p_post.mode, v_count + 2);
  end if;
  return v_conv;
end $function$;

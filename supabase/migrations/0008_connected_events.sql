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

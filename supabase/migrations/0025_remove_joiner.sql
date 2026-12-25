-- The host can remove someone from a plan. That person can't message in its chat,
-- join again, ask to join or wait for a spot. The freed spot goes to the waiting list.

alter table public.post_joins add column removed_at timestamptz;
grant select (removed_at) on public.post_joins to authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined', 'waitlist_in', 'join_removed'));

-- Someone removed stays out, by any way back in.
create function public.removed_stays_out()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'post_joins' then
    if old.removed_at is not null and new.status <> 'left' then
      raise exception 'The host removed you from this plan.';
    end if;
  elsif exists (select 1 from public.post_joins
                 where post_id = new.post_id and user_id = new.user_id and removed_at is not null) then
    raise exception 'The host removed you from this plan.';
  end if;
  return new;
end $$;
revoke all on function public.removed_stays_out() from public, anon, authenticated;
create trigger removed_stays_out before update on public.post_joins
  for each row execute function public.removed_stays_out();
create trigger removed_stays_out before insert on public.join_requests
  for each row execute function public.removed_stays_out();
create trigger removed_stays_out before insert on public.waitlist
  for each row execute function public.removed_stays_out();

create function public.remove_joiner(p_post_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_post public.posts;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found or v_post.host_id <> auth.uid() then raise exception 'Only the host can remove people.'; end if;
  if v_post.status <> 'active' or v_post.ends_at <= now() then raise exception 'This plan is no longer open.'; end if;
  update public.post_joins set status = 'left', removed_at = now()
   where post_id = p_post_id and user_id = p_user_id and status <> 'left';
  if not found then raise exception 'This person is not in the plan.'; end if;
  insert into public.notifications (user_id, kind, title, body, link)
  values (p_user_id, 'join_removed', 'The host removed you from a plan', v_post.title, null);
  perform public.promote_waitlist(p_post_id);
end $$;
revoke execute on function public.remove_joiner(uuid, uuid) from public, anon;
grant execute on function public.remove_joiner(uuid, uuid) to authenticated;

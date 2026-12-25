-- After a meetup, people say who they actually met. Profiles show how many different people
-- met someone, which is a trust signal that comes from others, not from the person themselves.
create table public.meetup_confirmations (
  post_id uuid not null references public.posts (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, from_user, to_user),
  check (from_user <> to_user)
);
create index meetup_confirmations_to_user on public.meetup_confirmations (to_user);

alter table public.meetup_confirmations enable row level security;
-- You can see the confirmations you gave (to show "Met" on buttons). Adding goes through confirm_meetup.
create policy "read own confirmations" on public.meetup_confirmations for select to authenticated
  using (from_user = auth.uid());
grant select on public.meetup_confirmations to authenticated;

-- True if the person hosted the plan, or joined and didn't leave or get removed.
create or replace function public.was_in_plan(p_post_id uuid, p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.posts p where p.id = p_post_id and p.host_id = p_user_id)
      or exists (select 1 from public.post_joins j
                 where j.post_id = p_post_id and j.user_id = p_user_id
                   and j.status <> 'left' and j.removed_at is null);
$$;
revoke execute on function public.was_in_plan(uuid, uuid) from public, anon, authenticated;

create or replace function public.confirm_meetup(p_post_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if p_user_id = v_uid then raise exception 'You can''t confirm yourself'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarded_at is not null and not is_banned) then
    raise exception 'Account not ready';
  end if;
  if not exists (
    select 1 from public.posts p
    where p.id = p_post_id and p.status = 'active' and p.ends_at <= now() and coalesce(p.meetup_happened, true)
  ) then
    raise exception 'This plan hasn''t happened yet';
  end if;
  if not (public.was_in_plan(p_post_id, v_uid) and public.was_in_plan(p_post_id, p_user_id)) then
    raise exception 'You both need to have been in this plan';
  end if;
  if public.is_blocked_between(v_uid, p_user_id) then raise exception 'Not allowed'; end if;
  insert into public.meetup_confirmations (post_id, from_user, to_user)
  values (p_post_id, v_uid, p_user_id)
  on conflict do nothing;
end;
$$;
revoke execute on function public.confirm_meetup(uuid, uuid) from public, anon;
grant execute on function public.confirm_meetup(uuid, uuid) to authenticated;

-- How many different people said they met this person.
create or replace function public.get_met_count(p_user_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(distinct c.from_user)::int
  from public.meetup_confirmations c
  join public.profiles f on f.id = c.from_user and not f.is_banned
  where auth.uid() is not null and c.to_user = p_user_id
    and not public.is_blocked_between(p_user_id, auth.uid());
$$;
revoke execute on function public.get_met_count(uuid) from public, anon;
grant execute on function public.get_met_count(uuid) to authenticated;

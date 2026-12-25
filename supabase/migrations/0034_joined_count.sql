-- How many past meetups someone joined (not hosted), for the trust line on profiles.
create or replace function public.get_joined_count(p_user_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.post_joins j
  join public.posts p on p.id = j.post_id
  where auth.uid() is not null and j.user_id = p_user_id
    and j.status <> 'left' and j.removed_at is null
    and p.host_id <> p_user_id
    and p.status = 'active' and p.ends_at <= now() and coalesce(p.meetup_happened, true)
    and not public.is_blocked_between(p_user_id, auth.uid());
$$;

revoke execute on function public.get_joined_count(uuid) from public, anon;
grant execute on function public.get_joined_count(uuid) to authenticated;

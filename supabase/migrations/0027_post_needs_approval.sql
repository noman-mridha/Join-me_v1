-- Anyone who can see a plan can see whether the host approves each person,
-- so visitors see the note and an Ask to join button too.
create function public.post_needs_approval(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p.needs_approval from public.posts p
  join public.profiles pr on pr.id = p.host_id
  where p.id = p_id and not pr.is_banned
    and (auth.uid() is null or not public.is_blocked_between(p.host_id, auth.uid()));
$$;
revoke execute on function public.post_needs_approval(uuid) from public;
grant execute on function public.post_needs_approval(uuid) to anon, authenticated;

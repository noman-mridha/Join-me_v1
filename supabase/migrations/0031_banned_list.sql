-- The admin page lists every banned account, with when it was banned, so any can be unbanned.

alter table public.profiles add column banned_at timestamptz;
update public.profiles set banned_at = now() where is_banned and banned_at is null;

create or replace function public.admin_set_ban(p_user_id uuid, p_ban boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_user_id = auth.uid() then raise exception 'You can''t ban your own account.'; end if;
  update public.profiles
     set is_banned = p_ban,
         banned_at = case when p_ban then coalesce(banned_at, now()) end
   where id = p_user_id;
end $$;

create function public.admin_banned()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  return (
    select coalesce(json_agg(b order by b.banned_at desc nulls last), '[]'::json)
    from (
      select pr.id, pr.first_name, pr.banned_at,
             (select count(*) from public.reports r where r.reported_user_id = pr.id)::int as reports
      from public.profiles pr
      where pr.is_banned
      order by pr.banned_at desc nulls last
      limit 200
    ) b
  );
end $$;
revoke execute on function public.admin_banned() from public, anon;
grant execute on function public.admin_banned() to authenticated;

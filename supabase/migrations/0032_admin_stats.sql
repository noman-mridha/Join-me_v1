-- A few numbers at the top of the admin page, to see how the app is doing.
create function public.admin_stats()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  return json_build_object(
    'accounts', (select count(*) from public.profiles where onboarded_at is not null),
    'new_accounts_week', (select count(*) from public.profiles
                           where onboarded_at is not null and onboarded_at > now() - interval '7 days'),
    'open_plans', (select count(*) from public.posts p join public.profiles pr on pr.id = p.host_id
                    where p.status = 'active' and p.ends_at > now() and not pr.is_banned),
    'joins_week', (select count(*) from public.post_joins where created_at > now() - interval '7 days'),
    'open_reports', (select count(*) from public.reports where status = 'open')
  );
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

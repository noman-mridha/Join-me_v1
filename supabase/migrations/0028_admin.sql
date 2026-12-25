-- A private page for the app's owner: read reports and feedback, mark reports done,
-- and ban or unban an account. Only accounts listed in admins can use it; nobody can
-- add themselves, because the list has no grants at all.

create table public.admins (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create function public.admin_reports()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  return (
    select coalesce(json_agg(r order by r.open desc, r.created_at desc), '[]'::json)
    from (
      select rp.id, rp.reason, rp.details, rp.status, rp.created_at, rp.status = 'open' as open,
             rp.reporter_id, a.first_name as reporter_name,
             rp.reported_user_id, b.first_name as reported_name, coalesce(b.is_banned, false) as reported_banned,
             rp.post_id, p.title as post_title,
             m.body as message_body
      from public.reports rp
      join public.profiles a on a.id = rp.reporter_id
      left join public.profiles b on b.id = rp.reported_user_id
      left join public.posts p on p.id = rp.post_id
      left join public.messages m on m.id = rp.message_id
      order by rp.created_at desc
      limit 200
    ) r
  );
end $$;
revoke execute on function public.admin_reports() from public, anon;
grant execute on function public.admin_reports() to authenticated;

create function public.admin_feedback()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  return (
    select coalesce(json_agg(f order by f.created_at desc), '[]'::json)
    from (
      select fb.id, fb.body, fb.page, fb.created_at, fb.user_id, pr.first_name as user_name
      from public.feedback fb
      left join public.profiles pr on pr.id = fb.user_id
      order by fb.created_at desc
      limit 200
    ) f
  );
end $$;
revoke execute on function public.admin_feedback() from public, anon;
grant execute on function public.admin_feedback() to authenticated;

create function public.admin_set_report_status(p_id bigint, p_status public.report_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  update public.reports set status = p_status where id = p_id;
end $$;
revoke execute on function public.admin_set_report_status(bigint, public.report_status) from public, anon;
grant execute on function public.admin_set_report_status(bigint, public.report_status) to authenticated;

-- A banned account's plans disappear from every list and it can't post, join or message.
create function public.admin_set_ban(p_user_id uuid, p_ban boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  if p_user_id = auth.uid() then raise exception 'You can''t ban your own account.'; end if;
  update public.profiles set is_banned = p_ban where id = p_user_id;
end $$;
revoke execute on function public.admin_set_ban(uuid, boolean) from public, anon;
grant execute on function public.admin_set_ban(uuid, boolean) to authenticated;

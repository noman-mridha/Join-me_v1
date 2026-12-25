-- Admins get an in-app notice when someone sends a report, with a link to the reports page.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined', 'waitlist_in', 'join_removed',
                  'plan_reminder', 'new_report'));

create function public.notify_admins_of_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, title, body, link)
  select a.user_id, 'new_report', 'New report: ' ||
         case new.reason when 'harassment' then 'harassment' when 'spam' then 'spam'
              when 'unsafe' then 'felt unsafe' when 'fake' then 'fake account' else 'something else' end,
         'Open the reports page to look at it.', '/admin'
  from public.admins a
  where a.user_id <> new.reporter_id;
  return new;
end $$;
revoke all on function public.notify_admins_of_report() from public, anon, authenticated;
create trigger notify_admins_of_report after insert on public.reports
  for each row execute function public.notify_admins_of_report();

-- Admins get an in-app notice when someone sends feedback, with a link to the reports page.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('join', 'join_confirmed', 'quiet_match', 'match_confirmed', 'match_cancelled',
                  'join_left', 'plan_cancelled', 'plan_changed',
                  'join_request', 'join_accepted', 'join_declined', 'waitlist_in', 'join_removed',
                  'plan_reminder', 'new_report', 'new_feedback'));

create function public.notify_admins_of_feedback()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, title, body, link)
  select a.user_id, 'new_feedback', 'New feedback',
         left(new.body, 80) || case when char_length(new.body) > 80 then '…' else '' end, '/admin'
  from public.admins a
  where a.user_id is distinct from new.user_id;
  return new;
end $$;
revoke all on function public.notify_admins_of_feedback() from public, anon, authenticated;
create trigger notify_admins_of_feedback after insert on public.feedback
  for each row execute function public.notify_admins_of_feedback();

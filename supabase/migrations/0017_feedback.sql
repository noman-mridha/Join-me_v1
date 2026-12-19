-- "Something wrong? Tell us": short notes from signed-in people.
-- Nobody can read them in the app; the owner reads them in the Supabase dashboard.
create table public.feedback (
  id         bigint generated always as identity primary key,
  user_id    uuid references public.profiles(id) on delete set null default auth.uid(),
  body       text not null check (char_length(body) between 3 and 1000),
  page       text check (page is null or char_length(page) <= 100),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant insert (body, page) on public.feedback to authenticated;
create policy "send feedback" on public.feedback for insert to authenticated
  with check (user_id = (select auth.uid()));

-- At most 5 notes a day per person, so the box can't be flooded.
create or replace function public.feedback_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.feedback
       where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Thanks! You have sent a lot today. Please try again tomorrow.';
  end if;
  return new;
end $$;
create trigger feedback_guard before insert on public.feedback
  for each row execute function public.feedback_guard();
revoke execute on function public.feedback_guard() from public, anon, authenticated;

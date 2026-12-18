-- "Delete my account" removes everything: profile, posts, chats, taps and notifications cascade.
-- The avatar file is removed by the app through the Storage API before this is called.
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Areas are optional now: an in-person plan may leave the area empty, and sign-up no longer asks for one.
-- Existing areas, and plans and profiles that have one, stay as they are.
alter table public.posts drop constraint if exists posts_check1;

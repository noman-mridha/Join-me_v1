-- More about each person, so others can get to know them before they meet.
-- All optional. Answers are short and picked from a fixed list of questions.
alter table public.profiles
  add column prompts jsonb not null default '[]'::jsonb,
  add column languages text[] not null default '{}',
  add column work text,
  add column looking_for text[] not null default '{}';

alter table public.profiles
  add constraint profiles_prompts_shape check (
    jsonb_typeof(prompts) = 'array' and jsonb_array_length(prompts) <= 3
  ),
  add constraint profiles_languages_size check (cardinality(languages) <= 8),
  add constraint profiles_work_size check (work is null or char_length(work) between 1 and 60),
  add constraint profiles_looking_for_values check (
    cardinality(looking_for) <= 6
    and looking_for <@ array['friends', 'talk', 'study', 'language', 'activity', 'explore']::text[]
  );

-- Each answer is {"q": "<question key>", "a": "<answer up to 150 characters>"}.
create or replace function public.valid_profile_prompts(p jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(
    jsonb_typeof(e) = 'object'
    and (e ->> 'q') in ('ask_me', 'good_talk', 'learning', 'happiest', 'free_day', 'home', 'when_we_meet', 'friends_who')
    and char_length(coalesce(e ->> 'a', '')) between 1 and 150
    and (select count(*) from jsonb_object_keys(e)) = 2
  ), true)
  from jsonb_array_elements(p) e
$$;

alter table public.profiles
  add constraint profiles_prompts_valid check (public.valid_profile_prompts(prompts));

grant update (prompts, languages, work, looking_for) on public.profiles to authenticated;

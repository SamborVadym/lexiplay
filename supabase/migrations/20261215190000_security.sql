-- Security tightening found in the database review. Nothing here changes what the app does today.
--
-- 1. public_profiles respects "hide me from leaderboards", and a first name is public only if the person allows it.
-- 2. avatar_file_count tells you about your own folder only.
-- 3. The pure helper functions are no longer callable by signed-out visitors through the API.
-- 4. Indexes for the leaderboards: only real-time rows (not deferred), with the columns the boards filter and sort by.

-- 1. Public profiles -------------------------------------------------------------------------------------------------
-- What other people may see: the nickname, or the first name when the person chose to show it (preferences.publicFirstName
-- = true; there is no switch in the app yet), and the photo. People who switched "show me on leaderboards" off are not
-- listed at all. The view runs with its owner's rights on purpose (RLS shows each person only their own row), so it
-- exposes exactly these columns and nothing else; Supabase's linter will point at it, that is expected.
drop view public.public_profiles;

create view public.public_profiles as
  select
    id,
    coalesce(nickname, case when preferences ->> 'publicFirstName' = 'true' then first_name end) as public_name,
    avatar_path
  from public.profiles
  where show_on_leaderboards;

comment on view public.public_profiles is 'Public part of a profile for people who allow it: nickname (or first name if they chose to show it) and photo. Never email or last name.';

revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;

-- 2. Photo count: your own folder only ----------------------------------------------------------------------------------
create or replace function public.avatar_file_count(owner uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)
  from storage.objects
  where bucket_id = 'avatars'
    and (storage.foldername(name))[1] = owner::text
    and owner = (select auth.uid());
$$;

-- 3. Helper functions ---------------------------------------------------------------------------------------------------
-- Signed-in people still need them: the check constraints on their rows call them with their rights.
revoke execute on function public.letters_fit(text, text) from public, anon;
revoke execute on function public.found_words_fit(text[], text, int) from public, anon;
revoke execute on function public.grammar_options_ok(text[]) from public, anon;
grant execute on function public.letters_fit(text, text) to authenticated;
grant execute on function public.found_words_fit(text[], text, int) to authenticated;
grant execute on function public.grammar_options_ok(text[]) to authenticated;

-- 4. Leaderboard indexes ----------------------------------------------------------------------------------------------
-- Boards never include rows sent later (`deferred`), so the indexes skip them: smaller, and exactly what the boards read.
-- A board is a time window (all time, week, day) per game setting, best score first; the daily word has its own board.
drop index public.word_builder_rounds_board;
drop index public.typing_tests_board;

create index word_builder_rounds_board on public.word_builder_rounds (duration_minutes, min_word_length, words_found desc, played_at)
  where not deferred;
create index word_builder_rounds_daily_board on public.word_builder_rounds (daily_date, words_found desc)
  where daily_date is not null and not deferred;
create index typing_tests_board on public.typing_tests (duration_s, variant, stop_on_error, wpm desc, played_at)
  where not deferred;

select private.record_migration('20261215190000_security');

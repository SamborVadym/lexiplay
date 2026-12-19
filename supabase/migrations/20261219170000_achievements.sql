-- Platform-wide achievements (Vadym, 2026-12-19): badges for every game and for the platform as a whole (a streak of
-- days, results played, games tried, duels won, an early or late game, a profile photo), each in up to three levels, as
-- on Duolingo, Quizlet and Khan Academy. Nothing new is stored: my_achievements works every count out from the player's
-- own rows whenever it is read (like memory_progress, which it reuses), so the browser can't award itself a badge and
-- deleting results takes the badges away with them. Which level each count reaches, and the avatar frames the levels
-- unlock, is decided in the browser from these counts (src/data/achievements.ts); the picked frame is a preference
-- (profiles.preferences.avatarFrame) and only the player sees it.
--
-- Skill counts use only what the server checked: typing speed and flawless tests come from live (checked) tests, the
-- longest word from live rounds (a round sent later is checked for letters, not pace). Days and hours are Kyiv time, as
-- for the daily word and the leagues.

/*
  The signed-in player's achievement counts; null when signed out.
  { results, games, streak, early, night, photo, duel_wins, words, long_word, daily, typing_wpm, typing_perfect,
    traps_best, grammar_best, sentences, memory_boards, memory_clean, memory_fastest_ms }
*/
create function public.my_achievements()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  memory jsonb;
begin
  if me is null then
    return null;
  end if;
  memory := public.memory_progress();
  return (
    with activity as (
      select r.played_at as at, 'word-builder' as game from public.word_builder_rounds r where r.user_id = me
      union all
      select t.played_at, 'typing-speed-test' from public.typing_tests t where t.user_id = me
      union all
      select r.last_at, 'english-traps' from public.traps_runs r where r.user_id = me and r.answered > 0
      union all
      select r.last_at, 'grammar-quiz' from public.grammar_runs r where r.user_id = me and r.answered > 0
      union all
      select r.last_at, 'sentence-builder' from public.sentence_runs r where r.user_id = me and r.answered > 0 and not r.practice
      union all
      select r.finished_at, 'memory-match' from public.memory_runs r where r.user_id = me and r.finished_at is not null
    ),
    local as (
      select (a.at at time zone 'Europe/Kyiv') as at, a.game from activity a
    ),
    days as (
      select distinct l.at::date as day from local l
    ),
    -- Days in a row share the same day minus their position.
    runs as (
      select d.day - (row_number() over (order by d.day))::int as run from days d
    )
    select jsonb_build_object(
      'results', (select count(*) from local),
      'games', (select count(distinct l.game) from local l),
      'streak', coalesce((select max(n) from (select count(*) as n from runs group by run) as lengths), 0),
      'early', (select count(*) from local l where extract(hour from l.at) between 4 and 7),
      'night', (select count(*) from local l where extract(hour from l.at) >= 22),
      'photo', (select case when p.avatar_path is null then 0 else 1 end from public.profiles p where p.id = me),
      'duel_wins', (public.my_duels('all', 1, 0) ->> 'won')::int,
      'words', (select coalesce(sum(r.words_found), 0) from public.word_builder_rounds r where r.user_id = me),
      'long_word', (select coalesce(max(length(w)), 0) from public.word_builder_rounds r, unnest(r.found_words) as w
        where r.user_id = me and not r.deferred),
      'daily', (select count(*) from public.word_builder_rounds r where r.user_id = me and r.daily_date is not null),
      'typing_wpm', (select coalesce(floor(max(t.wpm)), 0)::int from public.typing_tests t where t.user_id = me and not t.deferred),
      'typing_perfect', (select count(*) from public.typing_tests t where t.user_id = me and not t.deferred and t.accuracy = 100),
      'traps_best', (select coalesce(max(r.best), 0) from public.traps_runs r where r.user_id = me),
      'grammar_best', (select coalesce(max(r.best), 0) from public.grammar_runs r where r.user_id = me),
      'sentences', (select count(*) from public.sentence_answers a where a.user_id = me and a.first_try and not a.practice),
      'memory_boards', memory -> 'boards',
      'memory_clean', memory -> 'clean',
      'memory_fastest_ms', memory -> 'fastest_ms'
    )
  );
end;
$$;

revoke execute on function public.my_achievements() from public;
grant execute on function public.my_achievements() to authenticated;

select private.record_migration('20261219170000_achievements');

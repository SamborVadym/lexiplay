-- Server-checked Typing Speed Test results (like the Grammar Quiz and English Traps runs).
-- A signed-in player's test is a run: the browser starts it when the countdown begins and sends the text it is about to
-- show, the database keeps the clock, and when the time is up the browser sends what was typed. The database works out
-- the speed and accuracy itself, from the text and the typed letters and its own clock, and writes the result; the
-- browser never sends a score. A result that doesn't add up (time not up, nothing like a person's typing speed, a text that
-- isn't running English) is refused, and the game then keeps the test as "sent later": it shows in your own history, never
-- on leaderboards.
-- What this does NOT prove: the text is generated in the browser from public word lists, so the database can only check
-- that it looks like real text (see `typing_text_ok`), and a script that types the text at a human speed still gets a score
-- (about 180 wpm at most counts on the boards). It removes the cheap cheats: a made-up result, an easy text, a test that
-- took no time.
-- Run once in the SQL Editor, after 20261218120000_duel_invites.sql (PR 87).

create table public.typing_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  duration_s smallint not null check (duration_s in (30, 45, 60)),
  variant text not null check (variant in ('paragraphs', 'punctuation')),
  stop_on_error boolean not null,
  text text not null check (length(text) between 800 and 6000),
  finished_at timestamptz
);

create index typing_runs_user on public.typing_runs (user_id, started_at desc);

alter table public.typing_runs enable row level security;
create policy "Read own typing runs" on public.typing_runs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.typing_runs from anon, authenticated;
grant select on public.typing_runs to authenticated;

-- A test the database wrote from a run points at it. Tests from before runs, and ones sent later, have none.
alter table public.typing_tests
  add column session_id uuid unique references public.typing_runs (id) on delete cascade;

-- Tests the browser wrote on its own (before runs) can't be told from invented ones: from now on they count in the
-- player's own stats only, like results sent later. Only a run can put a result on a leaderboard or in a league.
update public.typing_tests set deferred = true where not deferred and session_id is null;

-- The browser may add tests only as "sent later". A live test comes only from finish_typing_run.
drop policy "Add own tests" on public.typing_tests;
create policy "Add own tests sent later" on public.typing_tests
  for insert to authenticated with check ((select auth.uid()) = user_id and deferred);

-- Rows written by a run have the database's own timing, so the pace trigger leaves them alone (as it does for Word
-- Builder's checked rounds). Everything else is as before.
create or replace function public.check_result_pace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  min_gap interval;
  last_played timestamptz;
  deferred_rows int;
begin
  if new.session_id is not null then
    return new;
  end if;

  if new.deferred then
    -- The browser's time, kept within the last week and not in the future.
    new.played_at := least(greatest(coalesce(new.played_at, now()), now() - interval '7 days'), now());
    select count(*) into deferred_rows
    from (
      select 1 from public.word_builder_rounds where user_id = new.user_id and deferred and played_at > now() - interval '1 day'
      union all
      select 1 from public.typing_tests where user_id = new.user_id and deferred and played_at > now() - interval '1 day'
    ) as recent;
    if deferred_rows >= 50 then
      raise exception 'too many results sent later today' using errcode = 'P0001';
    end if;
    return new;
  end if;

  new.played_at := now();
  if tg_table_name = 'word_builder_rounds' then
    min_gap := make_interval(secs => new.duration_minutes * 60 - 5);
    select max(played_at) into last_played from public.word_builder_rounds
    where user_id = new.user_id and not deferred and session_id is null;
  else
    min_gap := make_interval(secs => new.duration_s - 5);
    select max(played_at) into last_played from public.typing_tests
    where user_id = new.user_id and not deferred and session_id is null;
  end if;

  if last_played is not null and now() - last_played < min_gap then
    raise exception 'results sent faster than they can be played' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

/*
  Does this look like the text the test shows? The game builds it from common English words (paragraphs of about 2,800
  letters, or 200 words with punctuation and numbers), so a text of anything else is refused: long enough that a
  test can't be finished by typing a few letters, only plain letters, digits and punctuation, real-looking words, and no
  word making up much of it. Internal.
*/
create function public.typing_text_ok(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with words as (
    select lower(w) as w, count(*) over (partition by lower(w)) as c
    from regexp_split_to_table(p_text, ' ') as w
  ),
  stats as (
    select
      count(*) as total,
      count(distinct w) as distinct_words,
      max(c) as top_count,
      sum(length(regexp_replace(w, '[^a-z0-9]', '', 'g')))::numeric / nullif(count(*), 0) as average_length,
      bool_or(w = '') as has_empty
    from words
  )
  select p_text ~ '^[A-Za-z0-9 .,!?''-]+$'
    and length(p_text) between 800 and 6000
    and coalesce((select total >= 150 and distinct_words >= 100 and top_count <= 0.12 * total
      and average_length between 3 and 7 and not has_empty from stats), false);
$$;

revoke execute on function public.typing_text_ok(text) from public, anon, authenticated;

-- Starts a run (named by the browser) when the countdown begins, ending the caller's earlier unfinished ones. Signed-in players only.
create function public.start_typing_run(p_run uuid, p_duration int, p_variant text, p_stop_on_error boolean, p_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  run_id uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_duration is null or p_duration not in (30, 45, 60) or p_variant is null or p_variant not in ('paragraphs', 'punctuation')
     or p_stop_on_error is null then
    raise exception 'not a typing test' using errcode = '22023';
  end if;
  if p_text is null or not public.typing_text_ok(p_text) then
    raise exception 'not a typing text' using errcode = '22023';
  end if;
  if (select count(*) from public.typing_runs where user_id = me and started_at > now() - interval '1 day') >= 300 then
    raise exception 'too many runs today' using errcode = '54000';
  end if;
  -- An unfinished run is abandoned (the timer was cancelled, or the tab closed): it can never be finished later.
  update public.typing_runs set finished_at = now() where user_id = me and finished_at is null;
  -- The browser names its run, so a test shown at once and the result the database writes are the same test; a name
  -- that is already taken fails.
  insert into public.typing_runs (id, user_id, duration_s, variant, stop_on_error, text)
  values (coalesce(p_run, gen_random_uuid()), me, p_duration, p_variant, p_stop_on_error, p_text)
  returning id into run_id;
  return run_id;
end;
$$;

/*
  Finishes a run with what the player typed and writes the result. The time must really have passed: the run started 3
  seconds before the timer did (the countdown), so at least the test's length must have gone by, with a second and a
  half to spare for a slow connection, and at most two minutes more. A test ended early because the whole text was
  typed is timed from the countdown's end and must still be a speed a person can type.
  p_keystrokes is every key pressed (also ones deleted or refused), p_mistakes the wrong ones.
  Reply: { client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, mistakes }; calling it again
  returns the same result. The speed is counted like the game does: 5 letters a word, only right letters for wpm.
*/
create function public.finish_typing_run(p_run uuid, p_typed text, p_keystrokes int, p_mistakes int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  countdown constant numeric := 3;
  run public.typing_runs;
  test public.typing_tests;
  elapsed numeric;
  seconds numeric;
  typed text := coalesce(p_typed, '');
  right_chars int;
  raw numeric;
  net numeric;
  accuracy numeric;
begin
  select * into run from public.typing_runs where id = p_run and user_id = auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  select * into test from public.typing_tests where session_id = run.id;
  if test.id is not null then
    return jsonb_build_object('client_id', test.client_id, 'played_at', test.played_at, 'duration_s', test.duration_s,
      'variant', test.variant, 'stop_on_error', test.stop_on_error, 'wpm', test.wpm, 'raw_wpm', test.raw_wpm,
      'accuracy', test.accuracy, 'mistakes', test.mistakes);
  end if;
  if run.finished_at is not null then
    raise exception 'run over' using errcode = '22023';
  end if;

  elapsed := extract(epoch from now() - run.started_at);
  if elapsed > run.duration_s + countdown + 120 then
    raise exception 'run over' using errcode = '22023';
  end if;

  if p_keystrokes is null or p_mistakes is null or p_mistakes < 0 or p_keystrokes < 0 or p_keystrokes > 20000 then
    raise exception 'bad counts' using errcode = '22023';
  end if;
  if length(typed) > length(run.text) or (run.stop_on_error and typed <> left(run.text, length(typed))) then
    raise exception 'typed text does not fit' using errcode = '22023';
  end if;
  select count(*) into right_chars
  from generate_series(1, length(typed)) as i
  where substr(typed, i, 1) = substr(run.text, i, 1);
  -- Every typed letter that is wrong was a wrong key, and every right letter a right one.
  if p_mistakes < length(typed) - right_chars or p_keystrokes - p_mistakes < right_chars or p_mistakes > 5000 then
    raise exception 'bad counts' using errcode = '22023';
  end if;

  if elapsed - countdown >= run.duration_s - 1.5 then
    seconds := run.duration_s;
  elsif typed = run.text then
    seconds := greatest(elapsed - countdown, 1);
  else
    raise exception 'time is not up' using errcode = '22023';
  end if;

  raw := round(length(typed) / 5.0 / (seconds / 60.0), 1);
  net := round(right_chars / 5.0 / (seconds / 60.0), 1);
  -- Nobody types above 250 words a minute, and keys can't come faster than 20 a second.
  if raw > 250 or p_keystrokes > seconds * 20 + 10 then
    raise exception 'too fast' using errcode = '22023';
  end if;
  accuracy := case when p_keystrokes = 0 then 100 else round((p_keystrokes - p_mistakes) * 100.0 / p_keystrokes, 1) end;

  update public.typing_runs set finished_at = now() where id = run.id;
  insert into public.typing_tests
    (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, mistakes, deferred, session_id)
  values (run.user_id, run.id, run.duration_s, run.variant, run.stop_on_error, round(net), round(raw), round(accuracy),
    p_mistakes, false, run.id)
  returning * into test;
  return jsonb_build_object('client_id', test.client_id, 'played_at', test.played_at, 'duration_s', test.duration_s,
    'variant', test.variant, 'stop_on_error', test.stop_on_error, 'wpm', test.wpm, 'raw_wpm', test.raw_wpm,
    'accuracy', test.accuracy, 'mistakes', test.mistakes);
end;
$$;

revoke execute on function public.start_typing_run(uuid, int, text, boolean, text), public.finish_typing_run(uuid, text, int, int)
  from public, anon;
grant execute on function public.start_typing_run(uuid, int, text, boolean, text), public.finish_typing_run(uuid, text, int, int)
  to authenticated;

-- Deleting your results takes your typing runs too (they carry the tests they wrote). Duels stay, as before.
create or replace function public.delete_my_results()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.grammar_seen where user_id = me;
  delete from public.grammar_runs where user_id = me;
  delete from public.traps_runs where user_id = me;
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me and duel_id is null;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
  delete from public.typing_runs where user_id = me;
end;
$$;

select private.record_migration('20261218130000_typing_runs');

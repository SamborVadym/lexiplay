-- Sentence Builder: put shuffled English words into the right order, checked on the server in runs (like the Grammar Quiz).
-- The bank (`sentences`) is closed to the API: a run hands out each sentence's words shuffled, without the order, and
-- checks the order itself. A sentence gets two tries; the second wrong one shows the answer. Right on the first try is
-- what counts: it keeps the streak going, scores a league point, and the best streak of a run is what the Sentence
-- Builder board ranks (only when the run went at a person's pace). Every finished sentence of a signed-in player is one
-- row in `sentence_answers` that can't be changed; the profile's stats are worked out from those rows. A practice run
-- serves the player's own "tricky" sentences and counts on no board and in no league.
-- Signed-out visitors play runs too; theirs aren't kept. Run once in the SQL Editor, then the seed
-- supabase/seed/sentences.sql (the bank).

-- Tiles are single words (no spaces), at most 30 letters each. Internal.
create function public.sentence_tiles_ok(p_tiles text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(cardinality(p_tiles) between 3 and 14, false)
    and not exists (select 1 from unnest(p_tiles) as t where t is null or t !~ '^[^ ]{1,30}$');
$$;

-- The words of a sentence, sorted: two orders use the same tiles when these are equal. Internal.
create function public.sorted_tiles(p_tiles text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(t order by t collate "C"), '{}') from unnest(p_tiles) as t;
$$;

-- The right order as one line of text ("she has never been to London"). Internal.
create function public.sentence_key(p_tiles text[])
returns text
language sql
immutable
set search_path = ''
as $$
  select array_to_string(p_tiles, ' ');
$$;

-- Every other accepted order uses exactly the same tiles and differs from the main one. Internal.
create function public.sentence_alternatives_ok(p_tiles text[], p_alternatives text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_alternatives is not null and not exists (
    select 1 from unnest(p_alternatives) as a
    where a is null or a = public.sentence_key(p_tiles)
      or public.sorted_tiles(string_to_array(a, ' ')) <> public.sorted_tiles(p_tiles)
  );
$$;

-- The sentence as it is read: a capital letter and its ending ("She has never been to London."). Internal.
create function public.sentence_text(p_tiles text[], p_ending text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(left(public.sentence_key(p_tiles), 1)) || substr(public.sentence_key(p_tiles), 2) || p_ending;
$$;

create table public.sentences (
  id uuid primary key default gen_random_uuid(),
  -- A short slug such as `word-order` or `present-perfect`, used to group results.
  topic text not null check (topic ~ '^[a-z]+(-[a-z]+)*$' and length(topic) <= 40),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2')),
  -- The words in the right order, as the tiles show them: the first one in lower case unless it is "I" or a name, no
  -- final punctuation.
  tiles text[] not null check (public.sentence_tiles_ok(tiles)),
  ending text not null check (ending in ('.', '?', '!')),
  translation_uk text not null check (length(trim(translation_uk)) between 2 and 300),
  -- Other orders that are right too, each written like `sentence_key` ("last summer we went to the sea").
  alternatives text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (public.sentence_alternatives_ok(tiles, alternatives))
);

create unique index sentences_unique on public.sentences (lower(public.sentence_key(tiles)));
create index sentences_level on public.sentences (level) where active;

-- Only the run functions read the bank: the order is the answer.
alter table public.sentences enable row level security;
revoke all on public.sentences from anon, authenticated;

create table public.sentence_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  practice boolean not null default false,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  ended_at timestamptz,
  served uuid[] not null default '{}',
  -- Wrong tries on the sentence being built (a second wrong one finishes it).
  tries smallint not null default 0 check (tries between 0 and 1),
  -- When the sentence being built became the next one (handed out, or the one before was finished).
  current_at timestamptz not null default now(),
  answered int not null default 0 check (answered >= 0),
  solved int not null default 0 check (solved between 0 and answered),
  -- Right on the first try.
  correct int not null default 0 check (correct between 0 and solved),
  streak int not null default 0 check (streak between 0 and correct),
  -- A streak built faster than a person reads does not become the best, so best can be below streak.
  best int not null default 0 check (best between 0 and correct),
  best_at timestamptz,
  check (answered <= cardinality(served)),
  check (user_id is not null or not practice)
);

create index sentence_runs_user on public.sentence_runs (user_id, best desc);
create index sentence_runs_anonymous on public.sentence_runs (last_at) where user_id is null;

alter table public.sentence_runs enable row level security;
create policy "Read own sentence runs" on public.sentence_runs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.sentence_runs from anon, authenticated;
grant select on public.sentence_runs to authenticated;

-- One row per sentence a signed-in player finished. Written only by answer_sentence; never changed.
create table public.sentence_answers (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  run_id uuid not null references public.sentence_runs (id) on delete cascade,
  sentence_id uuid not null references public.sentences (id),
  practice boolean not null,
  solved boolean not null,
  first_try boolean not null check (solved or not first_try),
  -- Time from the sentence appearing to the last check, as the browser measured it (never more than the server saw).
  ms int not null check (ms between 0 and 3600000),
  answered_at timestamptz not null default now()
);

create index sentence_answers_user on public.sentence_answers (user_id, answered_at desc);
create index sentence_answers_sentence on public.sentence_answers (user_id, sentence_id);
create index sentence_answers_run on public.sentence_answers (run_id);

alter table public.sentence_answers enable row level security;
create policy "Read own sentence answers" on public.sentence_answers for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.sentence_answers from anon, authenticated;
grant select on public.sentence_answers to authenticated;

-- The caller's open run, locked; an error when it isn't theirs, is over, or went quiet for 30 minutes. Internal.
create function public.sentence_run_for(p_run uuid)
returns public.sentence_runs
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.sentence_runs;
begin
  select * into run from public.sentence_runs r where r.id = p_run and r.user_id is not distinct from auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  if run.ended_at is not null or run.last_at < now() - interval '30 minutes' then
    raise exception 'run over' using errcode = '22023';
  end if;
  return run;
end;
$$;

/*
  A player's tricky sentences: ones they got wrong on the first try at least once and whose latest try was not right on
  the first go either (building one right on the first try takes it off the list). Most misses first. Internal.
*/
create function public.tricky_sentences(p_user uuid, p_limit int)
returns table (sentence_id uuid, misses bigint, last_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.sentence_id, count(*) filter (where not a.first_try), max(a.answered_at)
  from public.sentence_answers a
  join public.sentences s on s.id = a.sentence_id and s.active
  where a.user_id = p_user
  group by a.sentence_id
  having not (array_agg(a.first_try order by a.answered_at desc, a.id desc))[1]
  order by 2 desc, 3 desc
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

-- The tiles in a random order that is not one of the right ones (when there is such an order). Internal.
create function public.shuffled_tiles(p_tiles text[], p_alternatives text[])
returns text[]
language plpgsql
volatile
set search_path = ''
as $$
declare
  shuffled text[];
  attempt int := 0;
begin
  loop
    attempt := attempt + 1;
    shuffled := array(select t from unnest(p_tiles) as t order by random());
    exit when attempt >= 20 or not (public.sentence_key(shuffled) = public.sentence_key(p_tiles)
      or public.sentence_key(shuffled) = any(p_alternatives));
  end loop;
  return shuffled;
end;
$$;

-- Starts a run, ending the caller's earlier ones (leaving the game, or reloading, starts over). A practice run serves
-- the player's tricky sentences, so it needs an account.
create function public.start_sentence_run(p_practice boolean default false)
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
    if coalesce(p_practice, false) then
      raise exception 'not signed in' using errcode = '42501';
    end if;
    -- Signed-out runs are kept only while they are played.
    delete from public.sentence_runs where user_id is null and last_at < now() - interval '2 hours';
  else
    if (select count(*) from public.sentence_runs where user_id = me and started_at > now() - interval '1 day') >= 200 then
      raise exception 'too many runs today' using errcode = '54000';
    end if;
    update public.sentence_runs set ended_at = now() where user_id = me and ended_at is null;
  end if;
  insert into public.sentence_runs (user_id, practice) values (me, coalesce(p_practice, false)) returning id into run_id;
  return run_id;
end;
$$;

/*
  The next `p_count` sentences (at most 20) of a run, each with its tiles shuffled and without the order: for a level,
  the level and the one below it first, ones this run hasn't had before, then the ones the player built longest ago (a
  practice run takes the player's tricky sentences instead, and may give fewer). Every sentence handed out before must
  be finished first, and a run is at most 50 sentences (the game then starts a new run).
*/
create function public.next_sentences(p_run uuid, p_level text, p_count int default 10)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.sentence_runs := public.sentence_run_for(p_run);
  levels constant text[] := array['A1', 'A2', 'B1', 'B2'];
  level_index int := array_position(levels, p_level);
  wanted int := least(greatest(coalesce(p_count, 10), 1), 20);
  picked uuid[];
begin
  if level_index is null then
    raise exception 'Unknown level: %', p_level using errcode = '22023';
  end if;
  if run.answered < cardinality(run.served) then
    raise exception 'finish the sentences first' using errcode = '22023';
  end if;
  if cardinality(run.served) >= 50 then
    raise exception 'run over' using errcode = '22023';
  end if;
  if run.practice then
    select array_agg(t.sentence_id) into picked
    from (
      select x.sentence_id from public.tricky_sentences(run.user_id, 50) x
      where not (x.sentence_id = any(run.served))
      order by x.misses desc, x.last_at desc
      limit wanted
    ) as t;
  else
    select array_agg(t.id) into picked
    from (
      select s.id
      from public.sentences s
      left join lateral (
        select max(a.answered_at) as at from public.sentence_answers a where a.user_id = run.user_id and a.sentence_id = s.id
      ) as seen on true
      where s.active
      order by
        s.id = any(run.served),
        case when array_position(levels, s.level) between level_index - 1 and level_index then 0 else 1 end,
        abs(array_position(levels, s.level) - level_index),
        seen.at nulls first,
        random()
      limit wanted
    ) as t;
  end if;
  update public.sentence_runs set served = served || coalesce(picked, '{}'), last_at = now(), current_at = now(), tries = 0
  where id = run.id;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'topic', s.topic, 'level', s.level,
      'tiles', to_jsonb(public.shuffled_tiles(s.tiles, s.alternatives)), 'ending', s.ending,
      'translation_uk', s.translation_uk) order by p.n)
    from unnest(picked) with ordinality as p(id, n)
    join public.sentences s on s.id = p.id
  ), '[]'::jsonb);
end;
$$;

/*
  Checks the order the player built for the run's next sentence (all its tiles, as text). At least a second after the
  sentence was handed out or the last check. A first wrong try ends nothing: { correct: false, done: false, streak: 0,
  best }. Otherwise the sentence is finished: { correct, done: true, first_try, answer (the order that was right: the
  player's own when right, else the main one), streak, best }. p_ms is the browser's time on the sentence; it can't be
  more than the server saw. The streak is sentences right on the first try in a row; it only counts as the best when the
  run went at a person's pace (3 s a sentence on average).
*/
create function public.answer_sentence(p_run uuid, p_sentence uuid, p_words text[], p_ms int default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.sentence_runs := public.sentence_run_for(p_run);
  s public.sentences;
  built text;
  is_right boolean;
  first boolean;
  new_streak int;
  paced boolean;
  seen_ms int;
begin
  if run.answered >= cardinality(run.served) or run.served[run.answered + 1] <> p_sentence then
    raise exception 'not the next sentence' using errcode = '22023';
  end if;
  if now() < run.last_at + interval '1 second' then
    raise exception 'too fast' using errcode = '22023';
  end if;
  select * into s from public.sentences x where x.id = p_sentence;
  if p_words is null or public.sorted_tiles(p_words) <> public.sorted_tiles(s.tiles) then
    raise exception 'not the tiles of this sentence' using errcode = '22023';
  end if;
  built := public.sentence_key(p_words);
  is_right := built = public.sentence_key(s.tiles) or built = any(s.alternatives);

  if not is_right and run.tries = 0 then
    update public.sentence_runs set tries = 1, streak = 0, last_at = now() where id = run.id;
    return jsonb_build_object('correct', false, 'done', false, 'streak', 0, 'best', run.best);
  end if;

  first := is_right and run.tries = 0;
  new_streak := case when first then run.streak + 1 else 0 end;
  paced := extract(epoch from now() - run.started_at) >= 3 * (run.answered + 1);
  seen_ms := least(floor(extract(epoch from now() - run.current_at) * 1000), 3600000)::int;
  update public.sentence_runs set
    answered = answered + 1,
    solved = solved + is_right::int,
    correct = correct + first::int,
    streak = new_streak,
    best = case when paced then greatest(best, new_streak) else best end,
    best_at = case when paced and new_streak > best then now() else best_at end,
    tries = 0,
    last_at = now(),
    current_at = now()
  where id = run.id;
  if run.user_id is not null then
    insert into public.sentence_answers (user_id, run_id, sentence_id, practice, solved, first_try, ms)
    values (run.user_id, run.id, s.id, run.practice, is_right, first, greatest(0, least(coalesce(p_ms, seen_ms), seen_ms)));
  end if;
  return jsonb_build_object('correct', is_right, 'done', true, 'first_try', first,
    'answer', to_jsonb(case when is_right then p_words else s.tiles end),
    'streak', new_streak, 'best', case when paced then greatest(run.best, new_streak) else run.best end);
end;
$$;

-- Ends a run when the player leaves. Ending an ended run does nothing.
create function public.end_sentence_run(p_run uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.sentence_runs set ended_at = coalesce(ended_at, now())
  where id = p_run and user_id is not distinct from auth.uid();
$$;

/*
  The caller's Sentence Builder stats, from their answers (practice runs left out of the numbers): sentences finished,
  solved and right on the first try, the average time of a solved sentence and the fastest one right on the first try,
  the best streak, accuracy by topic, the days they built a sentence (in the last 400, as calendar days at the browser's
  UTC offset in minutes, for the daily streak) and up to 10 tricky sentences with their text and translation.
*/
create function public.my_sentence_stats(p_offset_minutes int default 0)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select a.*, s.topic from public.sentence_answers a join public.sentences s on s.id = a.sentence_id
    where a.user_id = auth.uid()
  ),
  counted as (select * from mine where not practice),
  offset_by as (select make_interval(mins => least(greatest(coalesce(p_offset_minutes, 0), -840), 840)) as shift)
  select jsonb_build_object(
    'answered', (select count(*) from counted),
    'solved', (select count(*) from counted where solved),
    'first_try', (select count(*) from counted where first_try),
    'average_ms', (select round(avg(ms)) from counted where solved),
    'best_ms', (select min(ms) from counted where first_try),
    'best', (select coalesce(max(best), 0) from public.sentence_runs where user_id = auth.uid() and not practice),
    'days', coalesce((
      select jsonb_agg(d order by d) from (
        select distinct ((m.answered_at at time zone 'UTC') + o.shift)::date as d
        from mine m, offset_by o where m.answered_at > now() - interval '400 days'
      ) as days
    ), '[]'::jsonb),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object('topic', topic, 'answered', answered, 'first_try', first_try) order by topic)
      from (select topic, count(*) as answered, count(*) filter (where first_try) as first_try from counted group by topic) as t
    ), '[]'::jsonb),
    'tricky', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'sentence', public.sentence_text(s.tiles, s.ending),
        'translation_uk', s.translation_uk, 'misses', x.misses) order by x.misses desc, x.last_at desc)
      from public.tricky_sentences(auth.uid(), 10) x
      join public.sentences s on s.id = x.sentence_id
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.sentence_tiles_ok(text[]), public.sorted_tiles(text[]), public.sentence_key(text[]),
  public.sentence_alternatives_ok(text[], text[]), public.sentence_text(text[], text), public.sentence_run_for(uuid),
  public.tricky_sentences(uuid, int), public.shuffled_tiles(text[], text[]) from public, anon, authenticated;
revoke execute on function public.start_sentence_run(boolean), public.next_sentences(uuid, text, int),
  public.answer_sentence(uuid, uuid, text[], int), public.end_sentence_run(uuid), public.my_sentence_stats(int) from public;
grant execute on function public.start_sentence_run(boolean), public.next_sentences(uuid, text, int),
  public.answer_sentence(uuid, uuid, text[], int), public.end_sentence_run(uuid) to anon, authenticated;
grant execute on function public.my_sentence_stats(int) to authenticated;

-- The Sentence Builder board: each player's best streak of sentences right on the first try (p_a and p_b are unused,
-- 0). The other games are as before.
create or replace function public.board_scores(p_game text, p_since timestamptz, p_until timestamptz, p_a int, p_b int)
returns table (user_id uuid, score numeric, achieved_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  (
    select distinct on (r.user_id) r.user_id, r.words_found::numeric, r.played_at
    from public.word_builder_rounds r
    where p_game = 'word-builder' and not r.deferred and r.words_found > 0 and r.mode <> 'duel'
      -- More words than one every 1.2 s can't have been typed; such a result stays in the player's own history only.
      and r.words_found <= r.duration_minutes * 50
      and r.duration_minutes = p_a and r.min_word_length = p_b
      and r.played_at >= p_since and r.played_at < p_until
    order by r.user_id, r.words_found desc, r.played_at
  )
  union all
  (
    select distinct on (t.user_id) t.user_id, t.wpm, t.played_at
    from public.typing_tests t
    where p_game = 'typing-test' and not t.deferred and t.wpm > 0
      -- Above this the figure is reported by the browser with nothing to back it; it stays in the player's own history.
      and t.wpm <= 180 and t.accuracy >= 80
      and t.duration_s = p_a
      and t.played_at >= p_since and t.played_at < p_until
    order by t.user_id, t.wpm desc, t.played_at
  )
  union all
  (
    select distinct on (x.user_id) x.user_id, x.best::numeric, x.best_at
    from public.traps_runs x
    where p_game = 'english-traps' and x.user_id is not null and x.best > 0
      and x.best_at >= p_since and x.best_at < p_until
    order by x.user_id, x.best desc, x.best_at
  )
  union all
  (
    select distinct on (g.user_id) g.user_id, g.best::numeric, g.best_at
    from public.grammar_runs g
    where p_game = 'grammar-quiz' and g.user_id is not null and g.best > 0
      and g.best_at >= p_since and g.best_at < p_until
    order by g.user_id, g.best desc, g.best_at
  )
  union all
  (
    select distinct on (s.user_id) s.user_id, s.best::numeric, s.best_at
    from public.sentence_runs s
    where p_game = 'sentence-builder' and s.user_id is not null and not s.practice and s.best > 0
      and s.best_at >= p_since and s.best_at < p_until
    order by s.user_id, s.best desc, s.best_at
  )
$$;

-- Sentence Builder in the leaderboards.
create or replace function public.leaderboard(p_game text, p_period text, p_a int, p_b int default 3, p_limit int default 10)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  since timestamptz := case p_period
    when 'today' then date_trunc('day', now() at time zone 'Europe/Kyiv') at time zone 'Europe/Kyiv'
    when 'week' then now() - interval '7 days'
    when 'all' then '-infinity'::timestamptz
  end;
  shown int := least(greatest(coalesce(p_limit, 10), 1), 50);
  total bigint;
  top jsonb;
  my_place bigint;
  my_score numeric;
  above numeric;
  before bigint;
begin
  if since is null or p_game is null or p_game not in ('word-builder', 'typing-test', 'english-traps', 'grammar-quiz', 'sentence-builder') then
    raise exception 'unknown leaderboard' using errcode = '22023';
  end if;

  with board as (select * from public.board_ranking(p_game, since, 'infinity', p_a, p_b, viewer)),
  me as (select b.place, b.score from board b where b.user_id = viewer)
  select
    count(*),
    coalesce(jsonb_agg(jsonb_build_object('place', b.place, 'name', b.name, 'avatar', b.avatar_path, 'score', b.score,
      'me', b.user_id is not distinct from viewer) order by b.place) filter (where b.place <= shown), '[]'::jsonb),
    (select place from me),
    (select score from me),
    max(b.score) filter (where b.place = (select place from me) - 1)
  into total, top, my_place, my_score, above
  from board b;

  if my_place is null then
    return jsonb_build_object('total', total, 'top', top, 'me', null);
  end if;

  if p_period = 'all' then
    select r.place into before
    from public.board_ranking(p_game, '-infinity', now() - interval '7 days', p_a, p_b, viewer) r
    where r.user_id = viewer;
  end if;

  return jsonb_build_object('total', total, 'top', top, 'me', jsonb_build_object(
    'place', my_place,
    'score', my_score,
    'above', above,
    'change', before - my_place
  ));
end;
$$;

-- Sentence Builder in the weekly leagues: each sentence right on the first try is a point, inside the same 300-a-day cap.
create or replace function public.league_points(p_user uuid, p_week date)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select (p_week::timestamp at time zone 'Europe/Kyiv') as since, ((p_week + 7)::timestamp at time zone 'Europe/Kyiv') as until
  ),
  scored as (
    select (r.played_at at time zone 'Europe/Kyiv')::date as day, r.words_found::numeric as points
    from public.word_builder_rounds r, bounds b
    where r.user_id = p_user and not r.deferred and r.played_at >= b.since and r.played_at < b.until
    union all
    -- A typing test: speed times accuracy, a third of it (60 wpm at 95% is 19 points).
    select (t.played_at at time zone 'Europe/Kyiv')::date, floor(t.wpm * t.accuracy / 300)
    from public.typing_tests t, bounds b
    where t.user_id = p_user and not t.deferred and t.played_at >= b.since and t.played_at < b.until
    union all
    select (x.started_at at time zone 'Europe/Kyiv')::date, x.correct
    from public.traps_runs x, bounds b
    where x.user_id = p_user and x.started_at >= b.since and x.started_at < b.until
    union all
    select (g.started_at at time zone 'Europe/Kyiv')::date, g.correct
    from public.grammar_runs g, bounds b
    where g.user_id = p_user and g.started_at >= b.since and g.started_at < b.until
    union all
    -- Sentence Builder: each sentence built right on the first try (practice runs score nothing).
    select (s.started_at at time zone 'Europe/Kyiv')::date, s.correct
    from public.sentence_runs s, bounds b
    where s.user_id = p_user and not s.practice and s.started_at >= b.since and s.started_at < b.until
  )
  select coalesce(sum(least(300, daily)), 0)::int
  from (select sum(points) as daily from scored group by day) as days;
$$;

-- Deleting your results takes your Sentence Builder runs and answers too.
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
  delete from public.sentence_answers where user_id = me;
  delete from public.sentence_runs where user_id = me;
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

select private.record_migration('20261218184500_sentence_builder');

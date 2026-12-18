-- English Grammar Quiz checked on the server, with a streak of right answers in a row (like English Traps).
-- A run starts when the player opens the quiz and ends when they leave (or after 30 minutes without an answer). The
-- server hands out the questions without their answers and checks each answer itself; the browser never sends a score.
-- The streak carries over from one set of 10 to the next while the run goes on: a mistake sets it back to 0. A run
-- keeps its best streak, which is what the Grammar Quiz board ranks. Signed-out visitors play runs too; theirs aren't kept.
-- Run once in the SQL Editor.

create table public.grammar_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  ended_at timestamptz,
  served uuid[] not null default '{}',
  answered int not null default 0 check (answered >= 0),
  correct int not null default 0 check (correct between 0 and answered),
  streak int not null default 0 check (streak between 0 and correct),
  -- A streak that went faster than a person reads does not become the best, so best can be below streak.
  best int not null default 0 check (best between 0 and correct),
  best_at timestamptz,
  check (answered <= cardinality(served))
);

create index grammar_runs_user on public.grammar_runs (user_id, best desc);
create index grammar_runs_anonymous on public.grammar_runs (last_at) where user_id is null;

alter table public.grammar_runs enable row level security;
create policy "Read own grammar runs" on public.grammar_runs for select to authenticated using (user_id = auth.uid());
revoke all on public.grammar_runs from anon, authenticated;
grant select on public.grammar_runs to authenticated;

-- The answers are no longer readable: questions come only through a run.
revoke select on public.grammar_questions from anon, authenticated;
revoke execute on function public.random_grammar_questions(text, int) from anon, authenticated;

-- The caller's open run, locked; an error when it isn't theirs, is over, or went quiet for 30 minutes. Internal.
create function public.grammar_run_for(p_run uuid)
returns public.grammar_runs
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.grammar_runs;
begin
  select * into run from public.grammar_runs r where r.id = p_run and r.user_id is not distinct from auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  if run.ended_at is not null or run.last_at < now() - interval '30 minutes' then
    raise exception 'run over' using errcode = '22023';
  end if;
  return run;
end;
$$;

-- Starts a run, ending the caller's earlier ones (leaving the quiz, or reloading, starts over).
create function public.start_grammar_run()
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
    -- Signed-out runs are kept only while they are played.
    delete from public.grammar_runs where user_id is null and last_at < now() - interval '2 hours';
  else
    if (select count(*) from public.grammar_runs where user_id = me and started_at > now() - interval '1 day') >= 200 then
      raise exception 'too many runs today' using errcode = '54000';
    end if;
    update public.grammar_runs set ended_at = now() where user_id = me and ended_at is null;
  end if;
  insert into public.grammar_runs (user_id) values (me) returning id into run_id;
  return run_id;
end;
$$;

/*
  The next `p_count` questions (at most 20) of a run for a level, without their answers: the level and the one below it
  first, ones this run hasn't had before ones it has, then the ones the player saw longest ago. Every question handed
  out before must be answered first, and a run is at most 50 questions (the game then starts a new run).
*/
create function public.next_grammar_questions(p_run uuid, p_level text, p_count int default 10)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.grammar_runs := public.grammar_run_for(p_run);
  levels constant text[] := array['A1', 'A2', 'B1', 'B2', 'C1'];
  level_index int := array_position(levels, p_level);
  picked uuid[];
begin
  if level_index is null then
    raise exception 'Unknown level: %', p_level using errcode = '22023';
  end if;
  if run.answered < cardinality(run.served) then
    raise exception 'answer the questions first' using errcode = '22023';
  end if;
  if cardinality(run.served) >= 50 then
    raise exception 'run over' using errcode = '22023';
  end if;
  select array_agg(q.id) into picked
  from (
    select q.id
    from public.grammar_questions q
    left join public.grammar_seen s on s.question_id = q.id and s.user_id = run.user_id
    where q.active
    order by
      q.id = any(run.served),
      case when array_position(levels, q.level) between level_index - 1 and level_index then 0 else 1 end,
      abs(array_position(levels, q.level) - level_index),
      s.seen_at nulls first,
      random()
    limit least(greatest(coalesce(p_count, 10), 1), 20)
  ) as q;
  update public.grammar_runs set served = served || coalesce(picked, '{}'), last_at = now() where id = run.id;
  if run.user_id is not null then
    insert into public.grammar_seen (user_id, question_id)
      select run.user_id, p from unnest(coalesce(picked, '{}')) as p
    on conflict (user_id, question_id) do update set seen_at = now();
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', q.id, 'topic', q.topic, 'level', q.level, 'prompt', q.prompt, 'options', q.options) order by p.n)
    from unnest(picked) with ordinality as p(id, n)
    join public.grammar_questions q on q.id = p.id
  ), '[]'::jsonb);
end;
$$;

/*
  Answers the run's next question with one of its options (the text, since the browser shuffles them). At least a
  second after the question was handed out or the last answer. Reply: { correct, answer (the right option),
  explanation_uk, explanation_en, streak, best }. A streak only counts as the best when the run went at a person's pace
  (2.5 s a question on average, reading the rule included).
*/
create function public.answer_grammar(p_run uuid, p_question uuid, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.grammar_runs := public.grammar_run_for(p_run);
  q public.grammar_questions;
  right_answer text;
  is_right boolean;
  new_streak int;
  paced boolean;
begin
  if run.answered >= cardinality(run.served) or run.served[run.answered + 1] <> p_question then
    raise exception 'not the next question' using errcode = '22023';
  end if;
  if now() < run.last_at + interval '1 second' then
    raise exception 'too fast' using errcode = '22023';
  end if;
  select * into q from public.grammar_questions g where g.id = p_question;
  if p_answer is null or not (p_answer = any(q.options)) then
    raise exception 'not an option' using errcode = '22023';
  end if;
  right_answer := q.options[q.correct_index + 1];
  is_right := p_answer = right_answer;
  new_streak := case when is_right then run.streak + 1 else 0 end;
  paced := extract(epoch from now() - run.started_at) >= 2.5 * (run.answered + 1);
  update public.grammar_runs set
    answered = answered + 1,
    correct = correct + is_right::int,
    streak = new_streak,
    best = case when paced then greatest(best, new_streak) else best end,
    best_at = case when paced and new_streak > best then now() else best_at end,
    last_at = now()
  where id = run.id;
  return jsonb_build_object('correct', is_right, 'answer', right_answer, 'explanation_uk', q.explanation_uk,
    'explanation_en', q.explanation_en, 'streak', new_streak,
    'best', case when paced then greatest(run.best, new_streak) else run.best end);
end;
$$;

-- Ends a run when the player leaves. Ending an ended run does nothing.
create function public.end_grammar_run(p_run uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.grammar_runs set ended_at = coalesce(ended_at, now())
  where id = p_run and user_id is not distinct from auth.uid();
$$;

-- The caller's Grammar Quiz stats: best streak ever, questions answered and right, runs played.
create function public.my_grammar_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('best', coalesce(max(best), 0), 'answered', coalesce(sum(answered), 0),
    'correct', coalesce(sum(correct), 0), 'runs', count(*) filter (where answered > 0))
  from public.grammar_runs
  where user_id = auth.uid();
$$;

revoke execute on function public.grammar_run_for(uuid) from public, anon, authenticated;
revoke execute on function public.start_grammar_run(), public.next_grammar_questions(uuid, text, int),
  public.answer_grammar(uuid, uuid, text), public.end_grammar_run(uuid), public.my_grammar_stats() from public;
grant execute on function public.start_grammar_run(), public.next_grammar_questions(uuid, text, int),
  public.answer_grammar(uuid, uuid, text), public.end_grammar_run(uuid) to anon, authenticated;
grant execute on function public.my_grammar_stats() to authenticated;

-- The Grammar Quiz board: each player's best streak (p_a and p_b are unused, 0). The same as before for the other games.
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
$$;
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
  if since is null or p_game is null or p_game not in ('word-builder', 'typing-test', 'english-traps', 'grammar-quiz') then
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

-- Deleting your results takes your quiz runs and the questions you have seen too.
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
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261217140000_grammar_runs');

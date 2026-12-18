-- English Traps checked on the server, with a streak of right answers in a row.
-- A run starts when a player opens the game and ends when they leave (or after 30 minutes without an answer). The
-- server hands out the traps without their answers and checks each answer itself; the browser never sends a score.
-- The streak carries over from one set of 10 to the next while the run goes on: a mistake sets it back to 0. A run
-- keeps its best streak, which is what the Traps board ranks. Signed-out visitors play runs too; theirs aren't kept.

create table public.traps_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  -- When the last traps were handed out or answered.
  last_at timestamptz not null default now(),
  ended_at timestamptz,
  -- The traps handed out, in order; they are answered in that order.
  served uuid[] not null default '{}',
  answered int not null default 0 check (answered >= 0),
  correct int not null default 0 check (correct between 0 and answered),
  streak int not null default 0 check (streak between 0 and correct),
  best int not null default 0 check (best between streak and correct),
  best_at timestamptz,
  check (answered <= cardinality(served))
);

create index traps_runs_user on public.traps_runs (user_id, best desc);

alter table public.traps_runs enable row level security;
create policy "Read own runs" on public.traps_runs for select to authenticated using (user_id = auth.uid());
revoke all on public.traps_runs from anon, authenticated;
grant select on public.traps_runs to authenticated;

-- The answers are no longer readable: traps come only through a run.
revoke select on public.traps from anon, authenticated;
revoke execute on function public.random_traps(int) from anon, authenticated;

-- The caller's open run, locked; an error when it isn't theirs, is over, or went quiet for 30 minutes. Internal.
create function public.traps_run_for(p_run uuid)
returns public.traps_runs
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.traps_runs;
begin
  select * into run from public.traps_runs r where r.id = p_run and r.user_id is not distinct from auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  if run.ended_at is not null or run.last_at < now() - interval '30 minutes' then
    raise exception 'run over' using errcode = '22023';
  end if;
  return run;
end;
$$;

-- Starts a run, ending the caller's earlier ones (leaving the game, or reloading, starts over).
create function public.start_traps_run()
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
    delete from public.traps_runs where user_id is null and last_at < now() - interval '1 day';
  else
    if (select count(*) from public.traps_runs where user_id = me and started_at > now() - interval '1 day') >= 200 then
      raise exception 'too many runs today' using errcode = '54000';
    end if;
    update public.traps_runs set ended_at = now() where user_id = me and ended_at is null;
  end if;
  insert into public.traps_runs (user_id) values (me) returning id into run_id;
  return run_id;
end;
$$;

-- The next `p_count` traps (at most 20) of a run, without their answers: ones this run hasn't had come first. Every
-- trap handed out before must be answered first.
create function public.next_traps(p_run uuid, p_count int default 10)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.traps_runs := public.traps_run_for(p_run);
  picked uuid[];
begin
  if run.answered < cardinality(run.served) then
    raise exception 'answer the traps first' using errcode = '22023';
  end if;
  select array_agg(t.id) into picked
  from (
    select t.id from public.traps t
    where t.active
    order by t.id = any(run.served), random()
    limit least(greatest(coalesce(p_count, 10), 1), 20)
  ) as t;
  update public.traps_runs set served = served || coalesce(picked, '{}'), last_at = now() where id = run.id;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', t.id, 'topic', t.topic, 'level', t.level, 'prompt', t.prompt, 'options', t.options) order by p.n)
    from unnest(picked) with ordinality as p(id, n)
    join public.traps t on t.id = p.id
  ), '[]'::jsonb);
end;
$$;

/*
  Answers the run's next trap with one of its options (the text, since the browser shuffles them). At least a second
  after the trap was handed out or the last answer. Reply: { correct, answer (the right option), explanation_uk,
  example_en, streak, best }.
*/
create function public.answer_trap(p_run uuid, p_trap uuid, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.traps_runs := public.traps_run_for(p_run);
  trap public.traps;
  right_answer text;
  is_right boolean;
  new_streak int;
begin
  if run.answered >= cardinality(run.served) or run.served[run.answered + 1] <> p_trap then
    raise exception 'not the next trap' using errcode = '22023';
  end if;
  if now() < run.last_at + interval '1 second' then
    raise exception 'too fast' using errcode = '22023';
  end if;
  select * into trap from public.traps t where t.id = p_trap;
  if p_answer is null or not (p_answer = any(trap.options)) then
    raise exception 'not an option' using errcode = '22023';
  end if;
  right_answer := trap.options[trap.correct_index + 1];
  is_right := p_answer = right_answer;
  new_streak := case when is_right then run.streak + 1 else 0 end;
  update public.traps_runs set
    answered = answered + 1,
    correct = correct + is_right::int,
    streak = new_streak,
    best = greatest(best, new_streak),
    best_at = case when new_streak > best then now() else best_at end,
    last_at = now()
  where id = run.id;
  return jsonb_build_object('correct', is_right, 'answer', right_answer, 'explanation_uk', trap.explanation_uk,
    'example_en', trap.example_en, 'streak', new_streak, 'best', greatest(run.best, new_streak));
end;
$$;

-- Ends a run when the player leaves. Ending an ended run does nothing.
create function public.end_traps_run(p_run uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.traps_runs set ended_at = coalesce(ended_at, now())
  where id = p_run and user_id is not distinct from auth.uid();
$$;

-- The caller's Traps stats: best streak ever, traps answered and right, runs played.
create function public.my_traps_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('best', coalesce(max(best), 0), 'answered', coalesce(sum(answered), 0),
    'correct', coalesce(sum(correct), 0), 'runs', count(*) filter (where answered > 0))
  from public.traps_runs
  where user_id = auth.uid();
$$;

revoke execute on function public.traps_run_for(uuid) from public, anon, authenticated;
revoke execute on function public.start_traps_run(), public.next_traps(uuid, int), public.answer_trap(uuid, uuid, text),
  public.end_traps_run(uuid), public.my_traps_stats() from public;
grant execute on function public.start_traps_run(), public.next_traps(uuid, int), public.answer_trap(uuid, uuid, text),
  public.end_traps_run(uuid) to anon, authenticated;
grant execute on function public.my_traps_stats() to authenticated;

-- The Traps board: each player's best streak (p_a and p_b are unused, 0).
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
      and r.duration_minutes = p_a and r.min_word_length = p_b
      and r.played_at >= p_since and r.played_at < p_until
    order by r.user_id, r.words_found desc, r.played_at
  )
  union all
  (
    select distinct on (t.user_id) t.user_id, t.wpm, t.played_at
    from public.typing_tests t
    where p_game = 'typing-test' and not t.deferred and t.wpm > 0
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
    when 'today' then date_trunc('day', now() at time zone 'utc') at time zone 'utc'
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
  if since is null or p_game is null or p_game not in ('word-builder', 'typing-test', 'english-traps') then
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

-- League points: each right answer in a run is a point too, on the day the run started.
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
  )
  select coalesce(sum(least(300, daily)), 0)::int
  from (select sum(points) as daily from scored group by day) as days;
$$;

-- Deleting your results takes your Traps runs too.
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
  delete from public.traps_runs where user_id = me;
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261216210000_traps_runs');

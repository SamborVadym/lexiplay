-- Audit fixes, part 2: English Traps runs can't be farmed, and the league page stops recalculating every group.
-- Run once in the SQL Editor.

-- English Traps
-- A streak that went too fast does not count as a best, so the best may now be lower than the current streak.
do $$
declare
  c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.traps_runs'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%best%streak%'
  loop
    execute format('alter table public.traps_runs drop constraint %I', c);
  end loop;
end;
$$;
alter table public.traps_runs add check (best between 0 and correct);

create or replace function public.next_traps(p_run uuid, p_count int default 10)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.traps_runs := public.traps_run_for(p_run);
  picked uuid[];
begin
  -- A run is at most 50 traps (five sets); the game then starts a new run with a new streak.
  if cardinality(run.served) >= 50 then
    raise exception 'run over' using errcode = '22023';
  end if;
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
create or replace function public.answer_trap(p_run uuid, p_trap uuid, p_answer text)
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
  -- A streak ranks only if the run went at a person's pace: 2.5 s a trap on average, reading the explanation included.
  paced boolean;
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
  paced := extract(epoch from now() - run.started_at) >= 2.5 * (run.answered + 1);
  update public.traps_runs set
    answered = answered + 1,
    correct = correct + is_right::int,
    streak = new_streak,
    best = case when paced then greatest(best, new_streak) else best end,
    best_at = case when paced and new_streak > best then now() else best_at end,
    last_at = now()
  where id = run.id;
  return jsonb_build_object('correct', is_right, 'answer', right_answer, 'explanation_uk', trap.explanation_uk,
    'example_en', trap.example_en, 'streak', new_streak, 'best', case when paced then greatest(run.best, new_streak) else run.best end);
end;
$$;
-- League
drop function public.league_standings(date);

-- The standings of one week; with a tier and group only that group's (the profile asks for its own group only).
create function public.league_standings(p_week date, p_tier int default null, p_group int default null)
returns table (user_id uuid, tier smallint, group_no int, points int, place int, size int)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.tier, s.group_no, s.points,
    (row_number() over (partition by s.tier, s.group_no order by s.points desc, s.joined_at))::int,
    (count(*) over (partition by s.tier, s.group_no))::int
  from (
    select m.user_id, m.tier, m.group_no, m.joined_at, public.league_points(m.user_id, p_week) as points
    from public.league_members m
    where m.week = p_week
      and (p_tier is null or m.tier = p_tier)
      and (p_group is null or m.group_no = p_group)
  ) as s;
$$;

revoke execute on function public.league_standings(date, int, int) from public, anon, authenticated;

create or replace function public.my_league()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  w date := public.kyiv_week();
  shown boolean;
  mine int;
  member public.league_members;
  my_place int;
  my_size int;
  cutoff int;
  board jsonb;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform public.settle_leagues();
  select p.show_on_leaderboards into shown from public.profiles p where p.id = me;
  mine := public.league_points(me, w);
  if coalesce(shown, false) and mine > 0 then
    perform public.join_league(me, w);
  end if;
  select * into member from public.league_members where week = w and user_id = me;
  if member.user_id is not null then
    -- One calculation for the player's own group (it used to be three, over every group).
    with g as materialized (
      select s.user_id, s.points, s.place, s.size
      from public.league_standings(w, member.tier::int, member.group_no) s
    )
    select
      (select g.place from g where g.user_id = me),
      (select g.size from g where g.user_id = me),
      (select g.points from g where g.place = 5),
      (select jsonb_agg(jsonb_build_object(
          'name', public.public_name(g.user_id) -> 'name',
          'avatar', public.public_name(g.user_id) -> 'avatar',
          'points', g.points,
          'place', g.place,
          'me', g.user_id = me
        ) order by g.place)
       from g join public.profiles p on p.id = g.user_id
       where p.show_on_leaderboards or g.user_id = me)
    into my_place, my_size, cutoff, board;
  end if;
  return jsonb_build_object(
    'week', w,
    'ends_at', ((w + 7)::timestamp at time zone 'Europe/Kyiv'),
    'points', mine,
    'hidden', not coalesce(shown, false),
    'tier', member.tier,
    'place', my_place,
    'size', my_size,
    'promote', case when member.tier < 3 then least(5, my_size) else 0 end,
    'demote', case when member.tier > 0 then greatest(0, my_size - greatest(my_size - 5, 5)) else 0 end,
    'to_promotion', case when member.tier < 3 and my_place > 5 then cutoff - mine + 1 end,
    'group', coalesce(board, '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('week', h.week, 'tier', h.tier, 'place', h.place, 'points', h.points, 'move', h.move) order by h.week desc)
      from (select * from public.league_history where user_id = me order by week desc limit 8) as h
    ), '[]'::jsonb)
  );
end;
$$;

select private.record_migration('20261217110000_audit_fixes_2');

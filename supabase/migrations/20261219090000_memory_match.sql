-- Memory Match: 16 face-down cards, 8 English words and their Ukrainian translations; flip two at a time to find the
-- pairs. Checked on the server in runs: the board (which card is which) stays in the database and a card's text is
-- handed out only when it is flipped, so nobody can read the board ahead. The server keeps the clock (from the first
-- flip to the last pair) and counts the wrong pairs. A finished board at a person's pace (0.3 s a flip on average) is
-- what the Memory Match board ranks (fastest time; fewer wrong pairs break a tie of one player's own runs) and scores
-- 8 league points. Signed-out visitors play runs too; theirs aren't kept.
--
-- Duels: two players get the same board (the same words in the same places), each plays once when they like, and the
-- faster finished board wins (fewer wrong pairs break a tie). Like Word Builder duels: 7 days for someone to accept,
-- then 24 hours for both turns; the other side's time is shown only once both have played. A duel survives the
-- deletion of a player's account or results (its two results are kept on the duel itself).
--
-- The words come from Word Builder's dictionary (`words.translation_uk`): the first meaning of the translation, plain
-- lower-case Ukrainian only (no names, no notes in brackets), all eight different on a board. Run once in the SQL Editor.

-- The text of a word's card: the first meaning of its translation ("про, приблизно" -> "про"), or null when it isn't a
-- plain lower-case Ukrainian word or phrase of at most 16 letters. Internal.
create function public.memory_face(p_translation text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when f ~ '^[а-щьюяіїєґ''ʼ’]([а-щьюяіїєґ''ʼ’ -]{0,14}[а-щьюяіїєґ''ʼ’])?$' then f end
  from (select btrim(split_part(split_part(coalesce(p_translation, ''), ';', 1), ',', 1)) as f) as t;
$$;

-- A board is 8 words, their 8 card texts and the places of the 16 cards: `layout[i]` (card i - 1, counted from 0) is a
-- value v from 0 to 15; v % 8 is the pair, below 8 is the English card, from 8 the Ukrainian one. Internal.
create function public.memory_board_ok(p_words text[], p_faces text[], p_layout smallint[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(cardinality(p_words) = 8 and cardinality(p_faces) = 8 and cardinality(p_layout) = 16, false)
    and (select count(distinct w) from unnest(p_words) as w where w ~ '^[a-z]{2,15}$') = 8
    and (select count(distinct f) from unnest(p_faces) as f where f is not null and length(f) between 1 and 16) = 8
    and (select array_agg(v order by v) from unnest(p_layout) as v) = array(select generate_series(0, 15)::smallint);
$$;

create table public.memory_duels (
  id uuid primary key default gen_random_uuid(),
  -- Null once that player deleted their account (the duel stays for the other one).
  creator uuid references public.profiles (id) on delete set null,
  opponent uuid references public.profiles (id) on delete set null,
  words text[] not null,
  faces text[] not null,
  layout smallint[] not null,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  -- Each side's turn: when it started, and its result once the board was cleared (kept here, so deleting a run or an
  -- account doesn't change the duel's outcome).
  creator_started_at timestamptz,
  creator_ms int check (creator_ms between 0 and 3600000),
  creator_wrong int check (creator_wrong >= 0),
  opponent_started_at timestamptz,
  opponent_ms int check (opponent_ms between 0 and 3600000),
  opponent_wrong int check (opponent_wrong >= 0),
  check (public.memory_board_ok(words, faces, layout)),
  check (opponent is null or joined_at is not null),
  check (creator is null or opponent is null or creator <> opponent),
  check ((creator_ms is null) = (creator_wrong is null) and (creator_ms is null or creator_started_at is not null)),
  check ((opponent_ms is null) = (opponent_wrong is null) and (opponent_ms is null or opponent_started_at is not null))
);

create index memory_duels_creator on public.memory_duels (creator, created_at desc);
create index memory_duels_opponent on public.memory_duels (opponent, created_at desc);

alter table public.memory_duels enable row level security;
-- Players read their own duels, without the board (column grants); everything else goes through the functions below.
create policy "Read own memory duels" on public.memory_duels for select to authenticated
  using ((select auth.uid()) in (creator, opponent));
revoke all on public.memory_duels from anon, authenticated;
grant select (id, creator, opponent, created_at, joined_at) on public.memory_duels to authenticated;

create table public.memory_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  -- A duel turn: never on the board. `duel_id` is cleared when the duel goes; `duel` stays.
  duel boolean not null default false,
  duel_id uuid references public.memory_duels (id) on delete set null,
  words text[] not null,
  faces text[] not null,
  layout smallint[] not null,
  -- The cards found so far (0-15), and the first card of the pair being flipped.
  matched smallint[] not null default '{}',
  open_card smallint check (open_card between 0 and 15),
  flips int not null default 0 check (flips >= 0),
  -- Pairs flipped that didn't match.
  wrong int not null default 0 check (wrong >= 0),
  started_at timestamptz not null default now(),
  first_flip_at timestamptz,
  last_at timestamptz not null default now(),
  finished_at timestamptz,
  -- From the first flip to the last pair, as the server saw it.
  ms int check (ms between 0 and 3600000),
  -- Finished at a person's pace (0.3 s a flip on average): only these count on the board and in the leagues.
  paced boolean not null default false,
  check (public.memory_board_ok(words, faces, layout)),
  check ((finished_at is null) = (ms is null)),
  check (not paced or finished_at is not null),
  check (not duel or user_id is not null),
  check (duel_id is null or duel)
);

create index memory_runs_board on public.memory_runs (finished_at) where paced and not duel and user_id is not null;
create index memory_runs_user on public.memory_runs (user_id, finished_at desc);
create index memory_runs_anonymous on public.memory_runs (last_at) where user_id is null;

alter table public.memory_runs enable row level security;
create policy "Read own memory runs" on public.memory_runs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.memory_runs from anon, authenticated;
-- Never the board: reading `layout` during a run would give every pair away.
grant select (id, duel, duel_id, matched, flips, wrong, started_at, finished_at, ms, paced) on public.memory_runs to authenticated;

-- Before a profile goes: memory duels that nobody else could see any more are removed (never joined, or the other
-- player is gone too).
create function public.forget_memory_player()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.memory_duels
  where (creator = old.id and (joined_at is null or opponent is null)) or (opponent = old.id and creator is null);
  return old;
end;
$$;

create trigger forget_memory_player before delete on public.profiles
  for each row execute function public.forget_memory_player();

-- A new board: 8 random words for a size of word (p_level 'easy' 3-5 letters, 'medium' 4-7, 'hard' 6-10), each with a
-- different card text, and the 16 cards in a random order. Internal.
create function public.memory_new_board(p_level text, out words text[], out faces text[], out layout smallint[])
language plpgsql
volatile
set search_path = ''
as $$
declare
  shortest int := case p_level when 'easy' then 3 when 'medium' then 4 when 'hard' then 6 end;
  longest int := case p_level when 'easy' then 5 when 'medium' then 7 when 'hard' then 10 end;
begin
  if shortest is null then
    raise exception 'Unknown level: %', p_level using errcode = '22023';
  end if;
  select array_agg(t.word order by t.pick), array_agg(t.face order by t.pick) into words, faces
  from (
    select x.word, x.face, random() as pick
    from (
      select distinct on (public.memory_face(w.translation_uk)) w.word, public.memory_face(w.translation_uk) as face
      from public.words w
      where w.is_answer and length(w.word) between shortest and longest and public.memory_face(w.translation_uk) is not null
      order by public.memory_face(w.translation_uk), random()
    ) as x
    order by random()
    limit 8
  ) as t;
  if coalesce(cardinality(words), 0) < 8 then
    raise exception 'no words yet' using errcode = 'P0002';
  end if;
  layout := array(select g::smallint from generate_series(0, 15) as g order by random());
end;
$$;

-- What card p_card (0-15) of a run shows: { card, text, lang: 'en' | 'uk' }. Internal.
create function public.memory_card(r public.memory_runs, p_card int)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object('card', p_card,
    'text', case when v < 8 then r.words[v % 8 + 1] else r.faces[v % 8 + 1] end,
    'lang', case when v < 8 then 'en' else 'uk' end)
  from (select r.layout[p_card + 1] as v) as c;
$$;

-- The caller's run, locked; an error when it isn't theirs, is finished, went quiet for 30 minutes, or is older than 10
-- minutes (a board takes a minute or two; a duel turn left half-played is over then). Internal.
create function public.memory_run_for(p_run uuid)
returns public.memory_runs
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.memory_runs;
begin
  select * into run from public.memory_runs r where r.id = p_run and r.user_id is not distinct from auth.uid() for update;
  if run.id is null then
    raise exception 'no such run' using errcode = '22023';
  end if;
  if run.finished_at is not null or run.last_at < now() - interval '30 minutes' or run.started_at < now() - interval '10 minutes' then
    raise exception 'run over' using errcode = '22023';
  end if;
  return run;
end;
$$;

-- Starts a board for a size of word ('easy', 'medium' or 'hard') and returns its id. The cards' texts come one flip at
-- a time (flip_memory_card).
create function public.start_memory_run(p_level text default 'medium')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  board record;
  run_id uuid;
begin
  if me is null then
    -- Signed-out runs are kept only while they are played.
    delete from public.memory_runs where user_id is null and last_at < now() - interval '2 hours';
  elsif (select count(*) from public.memory_runs where user_id = me and started_at > now() - interval '1 day') >= 300 then
    raise exception 'too many runs today' using errcode = '54000';
  end if;
  board := public.memory_new_board(coalesce(p_level, 'medium'));
  insert into public.memory_runs (user_id, words, faces, layout) values (me, board.words, board.faces, board.layout)
  returning id into run_id;
  return run_id;
end;
$$;

/*
  Flips card p_card (0-15) of a run. The first card of a pair: { card, text, lang, pair: false }. The second:
  { card, text, lang, pair: true, match, flips, wrong, done }, and when that was the last pair also { ms, paced,
  pairs: [{ en, uk }] (the board's words, to learn), best_ms (the player's best time before this board, or null) }.
  A found card, or the open one again, is an error. The clock starts at the first flip.
*/
create function public.flip_memory_card(p_run uuid, p_card int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.memory_runs := public.memory_run_for(p_run);
  face jsonb;
  is_match boolean;
  found smallint[];
  finished boolean;
  took int;
  is_paced boolean;
  previous int;
begin
  if p_card is null or p_card not between 0 and 15 or p_card = any(run.matched) or p_card = run.open_card then
    raise exception 'not a card to flip' using errcode = '22023';
  end if;
  face := public.memory_card(run, p_card);

  if run.open_card is null then
    update public.memory_runs set open_card = p_card, flips = flips + 1, first_flip_at = coalesce(first_flip_at, now()),
      last_at = now()
    where id = run.id;
    return face || jsonb_build_object('pair', false);
  end if;

  is_match := run.layout[p_card + 1] % 8 = run.layout[run.open_card + 1] % 8;
  found := case when is_match then run.matched || array[run.open_card, p_card::smallint] else run.matched end;
  finished := cardinality(found) = 16;
  if finished then
    took := least(floor(extract(epoch from now() - run.first_flip_at) * 1000), 3600000)::int;
    is_paced := run.user_id is not null and took >= 300 * (run.flips + 1);
    if run.user_id is not null and not run.duel then
      select min(m.ms) into previous from public.memory_runs m
      where m.user_id = run.user_id and m.paced and not m.duel and m.id <> run.id;
    end if;
  end if;
  update public.memory_runs set
    matched = found,
    open_card = null,
    flips = flips + 1,
    wrong = wrong + (not is_match)::int,
    last_at = now(),
    finished_at = case when finished then now() end,
    ms = took,
    paced = coalesce(is_paced, false)
  where id = run.id;

  if finished and run.duel_id is not null then
    update public.memory_duels set
      creator_ms = case when creator = run.user_id then took else creator_ms end,
      creator_wrong = case when creator = run.user_id then run.wrong else creator_wrong end,
      opponent_ms = case when opponent = run.user_id then took else opponent_ms end,
      opponent_wrong = case when opponent = run.user_id then run.wrong else opponent_wrong end
    where id = run.duel_id;
  end if;

  return face || jsonb_build_object('pair', true, 'match', is_match, 'flips', run.flips + 1,
    'wrong', run.wrong + (not is_match)::int, 'done', finished)
    || case when finished then jsonb_build_object('ms', took, 'paced', is_paced, 'best_ms', previous,
      'pairs', (select jsonb_agg(jsonb_build_object('en', run.words[n], 'uk', run.faces[n]) order by n)
        from generate_series(1, 8) as n))
      else '{}'::jsonb end;
end;
$$;

-- The time a memory duel stops taking turns: 7 days to be accepted, then 24 hours from joining. Internal.
create function public.memory_duel_deadline(d public.memory_duels)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select case when d.joined_at is null then d.created_at + interval '7 days' else d.joined_at + interval '24 hours' end;
$$;

-- One side's turn: { turn: 'ready' } (not started), { turn: 'playing' }, or { turn: 'done', finished, ms, wrong } (a turn
-- left unfinished is over after 10 minutes and loses to any finished one). Internal.
create function public.memory_duel_side(p_started timestamptz, p_ms int, p_wrong int)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when p_ms is not null then jsonb_build_object('turn', 'done', 'finished', true, 'ms', p_ms, 'wrong', p_wrong)
    when p_started is null then jsonb_build_object('turn', 'ready')
    when p_started < now() - interval '10 minutes' then jsonb_build_object('turn', 'done', 'finished', false, 'ms', null, 'wrong', null)
    else jsonb_build_object('turn', 'playing')
  end;
$$;

-- One player of a memory duel: { name, avatar }, or { name: null, avatar: null, deleted: true } when they deleted their
-- account, or null when nobody has joined that side yet. Internal.
create function public.memory_duel_player(p_user uuid, p_was_there boolean)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_user is not null then public.duel_name(p_user)
    when p_was_there then jsonb_build_object('name', null, 'avatar', null, 'deleted', true)
  end;
$$;

-- Makes a duel on a new board ('easy', 'medium' or 'hard' words) and returns its id. Accounts only (not guests), at
-- most 20 a day.
create function public.create_memory_duel(p_level text default 'medium')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  board record;
  made uuid;
begin
  if me is null or public.is_guest() then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if (select count(*) from public.memory_duels where creator = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many duels today' using errcode = 'P0001';
  end if;
  board := public.memory_new_board(coalesce(p_level, 'medium'));
  insert into public.memory_duels (creator, words, faces, layout) values (me, board.words, board.faces, board.layout)
  returning id into made;
  return made;
end;
$$;

/*
  A memory duel as the caller sees it (anyone with the link, signed in or not). Reply: {
    id, status: 'open' (no opponent yet) | 'ready' (turns being played) | 'done' | 'expired',
    me: 'creator' | 'opponent' | null, deadline,
    creator: { name, avatar } (or deleted), opponent: the same or null,
    mine: { turn, finished?, ms?, wrong? } (players only),
    theirs: { turn } — with finished, ms and wrong only once both have played,
    sides: [creator side, opponent side] for a visitor once both have played,
    winner: once both have played, 'me' | 'them' | 'draw' (for a visitor 'creator' | 'opponent' | 'draw')
  }
  null when there is no such duel. The board is never in it.
*/
create function public.get_memory_duel(p_duel uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.memory_duels;
  me uuid := auth.uid();
  role text;
  a jsonb;
  b jsonb;
  mine jsonb;
  theirs jsonb;
  both_done boolean;
  winner text;
begin
  select * into d from public.memory_duels where id = p_duel;
  if d.id is null then
    return null;
  end if;
  role := case when me = d.creator then 'creator' when me = d.opponent then 'opponent' end;
  a := public.memory_duel_side(d.creator_started_at, d.creator_ms, d.creator_wrong);
  b := case when d.joined_at is null then jsonb_build_object('turn', 'none')
    else public.memory_duel_side(d.opponent_started_at, d.opponent_ms, d.opponent_wrong) end;
  both_done := a ->> 'turn' = 'done' and b ->> 'turn' = 'done';
  mine := case role when 'creator' then a when 'opponent' then b end;
  theirs := case role when 'creator' then b when 'opponent' then a end;
  if both_done then
    winner := case
      when (a ->> 'finished')::boolean is distinct from (b ->> 'finished')::boolean then
        case when (a ->> 'finished')::boolean then 'creator' else 'opponent' end
      when not (a ->> 'finished')::boolean then 'draw'
      when (a ->> 'ms')::int <> (b ->> 'ms')::int then case when (a ->> 'ms')::int < (b ->> 'ms')::int then 'creator' else 'opponent' end
      when (a ->> 'wrong')::int <> (b ->> 'wrong')::int then
        case when (a ->> 'wrong')::int < (b ->> 'wrong')::int then 'creator' else 'opponent' end
      else 'draw'
    end;
    if role is not null and winner <> 'draw' then
      winner := case when winner = role then 'me' else 'them' end;
    end if;
  elsif theirs is not null then
    theirs := jsonb_build_object('turn', theirs ->> 'turn');
  end if;
  return jsonb_build_object(
    'id', d.id,
    'status', case
      when both_done then 'done'
      when now() > public.memory_duel_deadline(d) then 'expired'
      when d.joined_at is null then 'open'
      else 'ready'
    end,
    'me', role,
    'deadline', public.memory_duel_deadline(d),
    'creator', public.memory_duel_player(d.creator, true),
    'opponent', public.memory_duel_player(d.opponent, d.joined_at is not null),
    'mine', mine,
    'theirs', case when role is null then null else theirs end,
    'sides', case when both_done and role is null then jsonb_build_array(a, b) end,
    'winner', winner
  );
end;
$$;

-- Opening a duel's link signed in: the first player who isn't its creator becomes the opponent. Returns get_memory_duel.
create function public.join_memory_duel(p_duel uuid)
returns jsonb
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
  update public.memory_duels set opponent = me, joined_at = now()
  where id = p_duel and joined_at is null and creator is not null and creator <> me and created_at > now() - interval '7 days';
  return public.get_memory_duel(p_duel);
end;
$$;

/*
  Starts the caller's turn on the duel's board, or picks up the one still being played: { run, found: [cards already
  found, as flip_memory_card shows them] }. One turn per player; the creator may play before anyone joins.
*/
create function public.start_memory_duel_turn(p_duel uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d public.memory_duels;
  run public.memory_runs;
  started timestamptz;
begin
  select * into d from public.memory_duels where id = p_duel for update;
  if d.id is null or me is null or me not in (d.creator, coalesce(d.opponent, d.creator)) then
    raise exception 'not your duel' using errcode = '42501';
  end if;
  started := case when me = d.creator then d.creator_started_at else d.opponent_started_at end;
  if started is not null then
    select * into run from public.memory_runs r
    where r.duel_id = d.id and r.user_id = me and r.finished_at is null
      and r.last_at > now() - interval '30 minutes' and r.started_at > now() - interval '10 minutes';
    if run.id is null then
      raise exception 'turn already played' using errcode = 'P0001';
    end if;
    return jsonb_build_object('run', run.id, 'found',
      coalesce((select jsonb_agg(public.memory_card(run, c) order by c) from unnest(run.matched) as c), '[]'::jsonb));
  end if;
  if now() > public.memory_duel_deadline(d) then
    raise exception 'duel expired' using errcode = 'P0001';
  end if;
  insert into public.memory_runs (user_id, duel, duel_id, words, faces, layout)
  values (me, true, d.id, d.words, d.faces, d.layout)
  returning * into run;
  if me = d.creator then
    update public.memory_duels set creator_started_at = run.started_at where id = d.id;
  else
    update public.memory_duels set opponent_started_at = run.started_at where id = d.id;
  end if;
  return jsonb_build_object('run', run.id, 'found', '[]'::jsonb);
end;
$$;

revoke execute on function public.memory_face(text), public.memory_board_ok(text[], text[], smallint[]),
  public.forget_memory_player(), public.memory_new_board(text), public.memory_card(public.memory_runs, int),
  public.memory_run_for(uuid), public.memory_duel_deadline(public.memory_duels), public.memory_duel_side(timestamptz, int, int),
  public.memory_duel_player(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.start_memory_run(text), public.flip_memory_card(uuid, int), public.create_memory_duel(text),
  public.get_memory_duel(uuid), public.join_memory_duel(uuid), public.start_memory_duel_turn(uuid) from public;
grant execute on function public.start_memory_run(text), public.flip_memory_card(uuid, int), public.get_memory_duel(uuid)
  to anon, authenticated;
grant execute on function public.create_memory_duel(text), public.join_memory_duel(uuid), public.start_memory_duel_turn(uuid)
  to authenticated;

-- The Memory Match board: each player's fastest board (p_a and p_b are unused, 0), in seconds with one decimal; lower is
-- better (board_ranking turns the order around). The other games are as before.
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
  union all
  (
    select distinct on (m.user_id) m.user_id, round(m.ms / 1000.0, 1), m.finished_at
    from public.memory_runs m
    where p_game = 'memory-match' and m.user_id is not null and m.paced and not m.duel
      and m.finished_at >= p_since and m.finished_at < p_until
    order by m.user_id, m.ms, m.wrong, m.finished_at
  )
$$;

-- Memory Match ranks the lowest time first; every other board the highest score.
create or replace function public.board_ranking(p_game text, p_since timestamptz, p_until timestamptz, p_a int, p_b int, p_viewer uuid)
returns table (user_id uuid, score numeric, place bigint, name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.score,
    row_number() over (order by case when p_game = 'memory-match' then -s.score else s.score end desc, s.achieved_at, s.user_id),
    coalesce(p.nickname, case when p.preferences ->> 'publicFirstName' = 'true' then p.first_name end),
    p.avatar_path
  from public.board_scores(p_game, p_since, p_until, p_a, p_b) s
  join public.profiles p on p.id = s.user_id
  where p.show_on_leaderboards or s.user_id = p_viewer
$$;

-- Memory Match in the leaderboards (`above` is the time of the player one place up).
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
  if since is null or p_game is null
    or p_game not in ('word-builder', 'typing-test', 'english-traps', 'grammar-quiz', 'sentence-builder', 'memory-match') then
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

-- Memory Match in the weekly leagues: a board cleared at a person's pace is 8 points (one a pair, duel turns too),
-- inside the same 300-a-day cap.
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
    union all
    -- Memory Match: a cleared board at a person's pace.
    select (m.finished_at at time zone 'Europe/Kyiv')::date, 8
    from public.memory_runs m, bounds b
    where m.user_id = p_user and m.paced and m.finished_at >= b.since and m.finished_at < b.until
  )
  select coalesce(sum(least(300, daily)), 0)::int
  from (select sum(points) as daily from scored group by day) as days;
$$;

-- Deleting your results takes your Memory Match runs too (memory duels keep their results, like Word Builder duels).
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
  delete from public.memory_runs where user_id = me;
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

select private.record_migration('20261219090000_memory_match');

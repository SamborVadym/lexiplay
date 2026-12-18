-- Duels: two players on the same hidden big word, 3 minutes each, played whenever each is ready. Each turn is a
-- server-checked round (challenge_sessions, kind 'duel'), so the database keeps the clock and checks every word.
-- The word stays in the database until a player presses Start; the other side's score and words are shown only when
-- both have played. Duel rounds count in the players' own stats but never on the public leaderboards.
-- Deadlines: 7 days for someone to accept, then 24 hours for both turns.

create table public.duels (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null references public.profiles (id) on delete cascade,
  opponent uuid references public.profiles (id) on delete cascade,
  big_word text not null references public.words (word),
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  creator_session uuid references public.challenge_sessions (id) on delete set null,
  opponent_session uuid references public.challenge_sessions (id) on delete set null,
  check (opponent is null or opponent <> creator),
  check ((opponent is null) = (joined_at is null))
);

create index duels_creator on public.duels (creator, created_at desc);
create index duels_opponent on public.duels (opponent, created_at desc);

alter table public.duels enable row level security;
-- Players read their own duels, without the word (column grants); everything else goes through the functions below.
create policy "Read own duels" on public.duels for select to authenticated
  using ((select auth.uid()) in (creator, opponent));
revoke all on public.duels from anon, authenticated;
grant select (id, creator, opponent, created_at, joined_at) on public.duels to authenticated;

alter table public.challenge_sessions add column duel_id uuid references public.duels (id) on delete cascade;
create unique index challenge_sessions_duel_turn on public.challenge_sessions (duel_id, user_id) where duel_id is not null;

-- Duel rounds stay off the public leaderboards.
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
$$;

-- The time a duel stops taking turns: 7 days to be accepted, then 24 hours from joining.
create function public.duel_deadline(d public.duels)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select case when d.joined_at is null then d.created_at + interval '7 days' else d.joined_at + interval '24 hours' end;
$$;

-- A player's public name (as on the leaderboards). Internal.
create function public.public_name(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', coalesce(p.nickname, case when p.preferences ->> 'publicFirstName' = 'true' then p.first_name end),
    'avatar', p.avatar_path
  )
  from public.profiles p where p.id = p_user;
$$;

revoke execute on function public.public_name(uuid) from public, anon, authenticated;
revoke execute on function public.duel_deadline(public.duels) from public, anon, authenticated;

-- Makes a duel on a random big word and returns its id. At most 20 a day.
create function public.create_duel()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  word text;
  made uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if (select count(*) from public.duels where creator = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many duels today' using errcode = 'P0001';
  end if;
  select w.word into word from public.words w where w.is_big order by random() limit 1;
  if word is null then
    raise exception 'no words yet' using errcode = 'P0002';
  end if;
  insert into public.duels (creator, big_word) values (me, word) returning id into made;
  return made;
end;
$$;

revoke execute on function public.create_duel() from public, anon;
grant execute on function public.create_duel() to authenticated;

-- One side of a duel as its viewer may see it. Internal.
create function public.duel_side(p_session uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when s.id is null then jsonb_build_object('turn', 'ready')
    when s.finished_at is null and s.ends_at + interval '5 seconds' > now() then jsonb_build_object('turn', 'playing')
    else jsonb_build_object('turn', 'done', 'score', cardinality(s.found_words), 'words', to_jsonb(s.found_words),
      'longest', coalesce((select max(length(w)) from unnest(s.found_words) as f (w)), 0))
  end
  from (select 1) as one
  left join public.challenge_sessions s on s.id = p_session;
$$;

revoke execute on function public.duel_side(uuid) from public, anon, authenticated;

/*
  A duel as the caller sees it (anyone with the link, signed in or not). Reply: {
    id, status: 'open' (no opponent yet) | 'ready' (turns being played) | 'done' | 'expired',
    me: 'creator' | 'opponent' | null, deadline,
    creator: { name, avatar }, opponent: { name, avatar } or null,
    mine: { turn: 'ready' | 'playing' | 'done', score?, words?, longest? } (players only),
    theirs: { turn } — score and words only once both have played,
    big_word and winner ('me' | 'them' | 'draw', or for a visitor 'creator' | 'opponent' | 'draw') only once both have played
  }
  null when there is no such duel.
*/
create function public.get_duel(p_duel uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.duels;
  me uuid := auth.uid();
  role text;
  a jsonb;
  b jsonb;
  mine jsonb;
  theirs jsonb;
  both_done boolean;
  status text;
  winner text;
begin
  select * into d from public.duels where id = p_duel;
  if d.id is null then
    return null;
  end if;
  role := case when me = d.creator then 'creator' when me = d.opponent then 'opponent' end;
  a := public.duel_side(d.creator_session);
  b := case when d.opponent is null then jsonb_build_object('turn', 'none') else public.duel_side(d.opponent_session) end;
  both_done := a ->> 'turn' = 'done' and b ->> 'turn' = 'done';
  status := case
    when both_done then 'done'
    when now() > public.duel_deadline(d) then 'expired'
    when d.opponent is null then 'open'
    else 'ready'
  end;
  mine := case role when 'creator' then a when 'opponent' then b end;
  theirs := case role when 'creator' then b when 'opponent' then a end;
  if both_done then
    winner := case
      when (a ->> 'score')::int <> (b ->> 'score')::int then
        case when (a ->> 'score')::int > (b ->> 'score')::int then 'creator' else 'opponent' end
      when (a ->> 'longest')::int <> (b ->> 'longest')::int then
        case when (a ->> 'longest')::int > (b ->> 'longest')::int then 'creator' else 'opponent' end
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
    'status', status,
    'me', role,
    'deadline', public.duel_deadline(d),
    'creator', public.public_name(d.creator),
    'opponent', case when d.opponent is not null then public.public_name(d.opponent) end,
    'mine', mine,
    'theirs', case when role is null and both_done then null else theirs end,
    'sides', case when both_done and role is null then jsonb_build_array(a, b) end,
    'big_word', case when both_done then d.big_word end,
    'winner', winner
  );
end;
$$;

revoke execute on function public.get_duel(uuid) from public;
grant execute on function public.get_duel(uuid) to anon, authenticated;

-- Opening a duel's link signed in: the first player who isn't its creator becomes the opponent. Returns get_duel.
create function public.join_duel(p_duel uuid)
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
  update public.duels set opponent = me, joined_at = now()
  where id = p_duel and opponent is null and creator <> me and created_at > now() - interval '7 days';
  return public.get_duel(p_duel);
end;
$$;

revoke execute on function public.join_duel(uuid) from public, anon;
grant execute on function public.join_duel(uuid) to authenticated;

-- Starts the caller's turn (or picks up the one still running): the word is shown only now. Returns the session.
create function public.start_duel_turn(p_duel uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d public.duels;
  turn public.challenge_sessions;
  old uuid;
begin
  select * into d from public.duels where id = p_duel for update;
  if d.id is null or me is null or me not in (d.creator, coalesce(d.opponent, d.creator)) then
    raise exception 'not your duel' using errcode = '42501';
  end if;
  select * into turn from public.challenge_sessions where duel_id = d.id and user_id = me;
  if turn.id is not null then
    if turn.finished_at is null and turn.ends_at > now() then
      return public.session_reply(turn);
    end if;
    raise exception 'turn already played' using errcode = 'P0001';
  end if;
  if now() > public.duel_deadline(d) then
    raise exception 'duel expired' using errcode = 'P0001';
  end if;

  for old in select id from public.challenge_sessions where user_id = me and finished_at is null loop
    perform public.close_session(old);
  end loop;

  insert into public.challenge_sessions (user_id, kind, big_word, duel_id, ends_at)
  values (me, 'duel', d.big_word, d.id, now() + interval '3 minutes')
  returning * into turn;
  if me = d.creator then
    update public.duels set creator_session = turn.id where id = d.id;
  else
    update public.duels set opponent_session = turn.id where id = d.id;
  end if;
  return public.session_reply(turn) || jsonb_build_object('duel', d.id);
end;
$$;

revoke execute on function public.start_duel_turn(uuid) from public, anon;
grant execute on function public.start_duel_turn(uuid) to authenticated;

select private.record_migration('20261216160000_duels');

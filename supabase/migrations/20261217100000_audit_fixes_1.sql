-- Audit fixes, part 1: sessions that clash, a double-tab race, the daily word that moved, pacing, anonymous run growth.
-- Nothing here changes a table's data. Run it once in the SQL Editor.

-- 1. The day's word is stored the first time it is asked for, so reloading the word list during the day can't change it.
create table public.daily_words (
  day date primary key,
  word text not null references public.words (word) on update cascade on delete cascade
);
alter table public.daily_words enable row level security;
revoke all on public.daily_words from anon, authenticated;

create or replace function public.daily_word(p_day date)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  picked text;
begin
  select word into picked from public.daily_words where day = p_day;
  if picked is null then
    select word into picked from public.words where is_big order by word
    offset (select abs(hashtext(p_day::text)::bigint) % greatest(count(*), 1) from public.words where is_big)
    limit 1;
    if picked is not null then
      insert into public.daily_words (day, word) values (p_day, picked) on conflict (day) do nothing;
      select word into picked from public.daily_words where day = p_day;
    end if;
  end if;
  return picked;
end;
$$;

revoke execute on function public.daily_word(date) from public, anon, authenticated;

-- The plain daily round (signed out) uses the same stored word.
create or replace function public.daily_round(p_day date, p_known text[] default '{}')
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select public.round_of(public.daily_word(p_day), p_known);
$$;

-- 2. Starting a round never cuts another running one short; two tabs starting at once wait for each other.
create or replace function public.start_daily()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := public.kyiv_today();
  big text := public.daily_word(public.kyiv_today());
  running public.challenge_sessions;
  old uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- Two tabs starting at once wait for each other, so the second one finds the first one's session.
  perform pg_advisory_xact_lock(hashtext('start:' || me::text));
  if big is null then
    raise exception 'no words yet' using errcode = 'P0002';
  end if;

  select * into running from public.challenge_sessions
  where user_id = me and kind = 'daily' and day = today and finished_at is null and ends_at > now()
  order by started_at desc limit 1;
  if running.id is not null then
    return public.session_reply(running);
  end if;

  -- Only attempts whose time is up are closed. A round that is still running (a duel turn in another tab) is not cut short.
  if exists (select 1 from public.challenge_sessions where user_id = me and finished_at is null and ends_at > now()) then
    raise exception 'another round is running' using errcode = 'P0001';
  end if;
  for old in select id from public.challenge_sessions where user_id = me and finished_at is null loop
    perform public.close_session(old);
  end loop;

  insert into public.challenge_sessions (user_id, kind, big_word, day, counted, ends_at)
  values (
    me, 'daily', big, today,
    not exists (select 1 from public.challenge_sessions where user_id = me and day = today and counted),
    now() + interval '3 minutes'
  )
  returning * into running;
  return public.session_reply(running);
end;
$$;
revoke execute on function public.start_daily() from public, anon;
grant execute on function public.start_daily() to authenticated;

create or replace function public.start_duel_turn(p_duel uuid)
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

  perform pg_advisory_xact_lock(hashtext('start:' || me::text));
  -- Only turns whose time is up are closed; the daily challenge running in another tab is not cut short.
  if exists (select 1 from public.challenge_sessions where user_id = me and finished_at is null and ends_at > now()) then
    raise exception 'another round is running' using errcode = 'P0001';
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

-- 3. Pacing that fits typing (see the comment inside).
create or replace function public.submit_word(p_session uuid, p_word text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.challenge_sessions;
  typed text := lower(btrim(coalesce(p_word, '')));
begin
  select * into s from public.challenge_sessions where id = p_session and user_id = auth.uid() for update;
  if s.id is null then
    raise exception 'no such session' using errcode = '42501';
  end if;
  if s.finished_at is not null or now() > s.ends_at + interval '5 seconds' then
    return 'time_up';
  end if;
  if length(typed) < s.min_length or typed !~ '^[a-z]+$' then
    return 'short';
  end if;
  if typed = any (s.found_words) then
    return 'duplicate';
  end if;
  -- A person needs time to read and type a word: 0.4 s plus 0.1 s a letter between words, and over a round no more
  -- than one word every 1.2 s on average (150 in 3 minutes, about twice what a fast player finds). A script that sends
  -- the answers it already has is slower than this only by giving up most of its words.
  if s.last_word_at is not null
     and now() - s.last_word_at < make_interval(secs => 0.4 + 0.1 * length(typed)) then
    return 'too_fast';
  end if;
  if cardinality(s.found_words) >= 15
     and extract(epoch from now() - s.started_at) / (cardinality(s.found_words) + 1) < 1.2 then
    return 'too_fast';
  end if;
  if not exists (select 1 from public.round_answers a where a.big_word = s.big_word and a.word = typed)
     and not exists (select 1 from public.words x where x.word = typed and x.is_extra and public.letters_fit(x.word, s.big_word)) then
    return 'not_word';
  end if;
  update public.challenge_sessions
  set found_words = found_words || typed, last_word_at = now()
  where id = s.id;
  return 'ok';
end;
$$;
revoke execute on function public.submit_word(uuid, text) from public, anon;
grant execute on function public.submit_word(uuid, text) to authenticated;

-- 4. Anonymous English Traps runs: they are removed after two hours, so the table can't grow without limit.
create index traps_runs_anonymous on public.traps_runs (last_at) where user_id is null;

create or replace function public.start_traps_run()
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
    delete from public.traps_runs where user_id is null and last_at < now() - interval '2 hours';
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

select private.record_migration('20261217100000_audit_fixes_1');

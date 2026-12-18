-- Server-checked rounds, and the daily challenge built on them.
-- In a checked round the database keeps the clock and checks every word as it is typed; the result is written by the
-- database, never by the browser. The daily challenge is one checked round a day on the same big word for everyone,
-- with fixed rules (3 minutes, words from 3 letters). The day changes at midnight Kyiv time, and only a player's first
-- attempt of the day counts on the daily board; later attempts are practice.
-- Note: the word list is public, so answers can be worked out offline. What checked rounds guarantee is that every
-- word is real, typed during the round's 3 minutes, no faster than a person types, and that the round really started.

-- Rounds get where they came from. The browser has no insert grant on these columns, so only the database sets them.
alter table public.word_builder_rounds
  add column mode text not null default 'free' check (mode in ('free', 'daily', 'duel')),
  add column session_id uuid unique;

create index word_builder_rounds_daily_challenge on public.word_builder_rounds (daily_date, words_found desc, played_at)
  where mode = 'daily';

-- Today's date in Kyiv, the challenge's calendar.
create function public.kyiv_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Kyiv')::date;
$$;

-- The day's big word (the same pick as daily_round). Internal.
create function public.daily_word(p_day date)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select word from public.words where is_big order by word
  offset (select abs(hashtext(p_day::text)) % greatest(count(*), 1) from public.words where is_big)
  limit 1;
$$;

revoke execute on function public.daily_word(date) from public, anon, authenticated;

-- The challenge's number: Daily #1 is the first day.
create function public.daily_number(p_day date)
returns int
language sql
immutable
set search_path = ''
as $$
  select (p_day - date '2026-12-16') + 1;
$$;

create table public.challenge_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('daily', 'duel')),
  big_word text not null references public.words (word),
  -- The Kyiv day of a daily attempt.
  day date,
  -- The first daily attempt of the day: the one on the board.
  counted boolean not null default false,
  minutes smallint not null default 3 check (minutes in (1, 3, 5)),
  min_length smallint not null default 3 check (min_length in (3, 4, 5)),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  finished_at timestamptz,
  found_words text[] not null default '{}',
  last_word_at timestamptz,
  check (kind <> 'daily' or day is not null)
);

create unique index challenge_sessions_one_counted on public.challenge_sessions (user_id, day) where counted;
create index challenge_sessions_user on public.challenge_sessions (user_id, started_at desc);

alter table public.challenge_sessions enable row level security;
create policy "Read own sessions" on public.challenge_sessions for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.challenge_sessions from anon, authenticated;
grant select on public.challenge_sessions to authenticated;

-- Live rounds are paced by the trigger below; a checked round's timing is the database's own, so it is exempt.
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
  if tg_table_name = 'word_builder_rounds' then
    -- Typing tests have no session_id column, so the field is read only here.
    if new.session_id is not null then
      return new;
    end if;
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
    select max(played_at) into last_played from public.typing_tests where user_id = new.user_id and not deferred;
  end if;

  if last_played is not null and now() - last_played < min_gap then
    raise exception 'results sent faster than they can be played' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Ends a session and writes its round (once). Returns the round's id. Internal.
create function public.close_session(p_session uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.challenge_sessions;
  possible int;
begin
  select * into s from public.challenge_sessions where id = p_session for update;
  if s.id is null or s.finished_at is not null then
    return;
  end if;
  update public.challenge_sessions set finished_at = least(now(), s.ends_at) where id = s.id;
  select count(*) into possible from public.round_answers a
  where a.big_word = s.big_word and length(a.word) >= s.min_length;
  insert into public.word_builder_rounds
    (user_id, client_id, duration_minutes, min_word_length, big_word, daily_date, found_words, missed_count, deferred, mode, session_id)
  values (
    s.user_id, s.id, s.minutes, s.min_length, s.big_word,
    case when s.counted then s.day end,
    s.found_words,
    greatest(possible - (select count(*) from unnest(s.found_words) f (w) where exists (
      select 1 from public.round_answers a where a.big_word = s.big_word and a.word = f.w)), 0),
    false,
    case when s.counted then 'daily' else s.kind end,
    s.id
  );
end;
$$;

revoke execute on function public.close_session(uuid) from public, anon, authenticated;

-- What the browser needs to play a session: never its answers.
create function public.session_reply(s public.challenge_sessions)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'session', s.id,
    'big_word', s.big_word,
    'translation', (select translation_uk from public.words where word = s.big_word),
    'possible', (select count(*) from public.round_answers a where a.big_word = s.big_word and length(a.word) >= s.min_length),
    'minutes', s.minutes,
    'min_length', s.min_length,
    'seconds_left', greatest(ceil(extract(epoch from s.ends_at - now())), 0)::int,
    'found', to_jsonb(s.found_words),
    'day', s.day,
    'number', case when s.day is not null then public.daily_number(s.day) end,
    'counted', s.counted
  );
$$;

revoke execute on function public.session_reply(public.challenge_sessions) from public, anon, authenticated;

-- Starts today's daily attempt, or picks up the one still running (a reload can't restart the clock). Earlier
-- sessions left unfinished are closed first, so an abandoned attempt still counts as played.
create function public.start_daily()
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
  if big is null then
    raise exception 'no words yet' using errcode = 'P0002';
  end if;

  select * into running from public.challenge_sessions
  where user_id = me and kind = 'daily' and day = today and finished_at is null and ends_at > now()
  order by started_at desc limit 1;
  if running.id is not null then
    return public.session_reply(running);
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

-- Checks one word of a running session. Replies: ok, duplicate, short, not_word, too_fast, time_up.
create function public.submit_word(p_session uuid, p_word text)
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
  -- A person needs most of a second per word; a burst faster than that is a script.
  if s.last_word_at is not null and now() - s.last_word_at < interval '700 milliseconds' then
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

-- Ends a session (at once, or when its time is up), writes its round and returns the result with every answer.
-- Calling it again returns the same result.
create function public.finish_session(p_session uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.challenge_sessions;
begin
  select * into s from public.challenge_sessions where id = p_session and user_id = auth.uid();
  if s.id is null then
    raise exception 'no such session' using errcode = '42501';
  end if;
  perform public.close_session(s.id);
  select * into s from public.challenge_sessions where id = p_session;
  return jsonb_build_object(
    'session', s.id,
    'big_word', s.big_word,
    'found', to_jsonb(s.found_words),
    'words_found', cardinality(s.found_words),
    'day', s.day,
    'number', case when s.day is not null then public.daily_number(s.day) end,
    'counted', s.counted,
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('word', a.word, 'uk', w.translation_uk) order by length(a.word) desc, a.word)
      from public.round_answers a join public.words w on w.word = a.word
      where a.big_word = s.big_word and length(a.word) >= s.min_length
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.finish_session(uuid) from public, anon;
grant execute on function public.finish_session(uuid) to authenticated;

select private.record_migration('20261216130000_checked_rounds');

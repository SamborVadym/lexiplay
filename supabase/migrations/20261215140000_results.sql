-- Game results in the database: every finished Word Builder round and Typing Speed Test is one row that can't be
-- changed afterwards. Stats, streaks, best scores and (later) leaderboards are computed from these rows.
-- Also: saved words, and per-person preferences and the leaderboard switch on `profiles`.
--
-- Rules (see the plan in the project docs):
-- - Each person reads and adds only their own rows. No updates; results are deleted only with the account
--   (or later through a "delete my data" function).
-- - `user_id` comes from the server (auth.uid()). `played_at` is the server's time, except for a "deferred" row (played
--   signed out or offline, sent later), whose time the browser gives; such rows never count on leaderboards.
-- - Check constraints reject implausible values; a trigger refuses rounds sent faster than they can be played.
-- - `client_id` is made in the browser for each round, so a retry or the merge of guest results never counts twice.

-- Helpers ------------------------------------------------------------------------------------------------------------

-- True when every letter of `word` is available in `big_word` (each letter used at most as often as it appears there).
create function public.letters_fit(word text, big_word text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select not exists (
    select 1
    from regexp_split_to_table(word, '') as letter
    group by letter
    having count(*) > length(big_word) - length(replace(big_word, letter, ''))
  );
$$;

-- True when every found word is a lowercase word of at least `min_length` letters, made of the big word's letters.
create function public.found_words_fit(words text[], big_word text, min_length int)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(w ~ '^[a-z]+$' and length(w) >= min_length and public.letters_fit(w, big_word)), true)
  from unnest(words) as w;
$$;

-- Word Builder rounds -------------------------------------------------------------------------------------------------

create table public.word_builder_rounds (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  client_id uuid not null,
  played_at timestamptz not null default now(),
  duration_minutes smallint not null check (duration_minutes in (1, 3, 5)),
  min_word_length smallint not null check (min_word_length in (3, 4, 5)),
  big_word text not null check (big_word ~ '^[a-z]{5,15}$'),
  -- The day of the daily word (the player's calendar day), or null for a normal round.
  daily_date date,
  found_words text[] not null default '{}' check (cardinality(found_words) <= 300),
  words_found smallint generated always as (cardinality(found_words)) stored,
  missed_count smallint not null default 0 check (missed_count between 0 and 2000),
  -- Sent later (played signed out, or offline): counts in your own stats, never on leaderboards.
  deferred boolean not null default false,
  unique (user_id, client_id),
  check (public.found_words_fit(found_words, big_word, min_word_length))
);

create index word_builder_rounds_user_played on public.word_builder_rounds (user_id, played_at desc);
create index word_builder_rounds_board on public.word_builder_rounds (duration_minutes, min_word_length, words_found desc);

-- Typing Speed Test results -------------------------------------------------------------------------------------------

create table public.typing_tests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  client_id uuid not null,
  played_at timestamptz not null default now(),
  duration_s smallint not null check (duration_s in (30, 45, 60)),
  variant text not null check (variant in ('paragraphs', 'punctuation')),
  stop_on_error boolean not null,
  wpm numeric(5, 1) not null check (wpm between 0 and 250),
  raw_wpm numeric(5, 1) not null check (raw_wpm between 0 and 300),
  accuracy numeric(4, 1) not null check (accuracy between 0 and 100),
  mistakes smallint not null default 0 check (mistakes between 0 and 5000),
  deferred boolean not null default false,
  unique (user_id, client_id),
  check (raw_wpm >= wpm)
);

create index typing_tests_user_played on public.typing_tests (user_id, played_at desc);
create index typing_tests_board on public.typing_tests (duration_s, wpm desc);

-- Saved words ---------------------------------------------------------------------------------------------------------

create table public.saved_words (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  word text not null check (word ~ '^[a-z]{2,30}$'),
  saved_at timestamptz not null default now(),
  primary key (user_id, word)
);

-- Preferences and the leaderboard switch ------------------------------------------------------------------------------

alter table public.profiles
  add column preferences jsonb not null default '{}'
    check (jsonb_typeof(preferences) = 'object' and pg_column_size(preferences) < 4096),
  add column show_on_leaderboards boolean not null default true;

grant update (preferences, show_on_leaderboards) on public.profiles to authenticated;

-- Limits: no faster than a round can be played, at most 50 deferred rows a day, at most 500 saved words --------------

create function public.check_result_pace()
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
    select max(played_at) into last_played from public.word_builder_rounds where user_id = new.user_id and not deferred;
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

create trigger word_builder_rounds_pace before insert on public.word_builder_rounds
  for each row execute function public.check_result_pace();
create trigger typing_tests_pace before insert on public.typing_tests
  for each row execute function public.check_result_pace();

create function public.check_saved_words_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.saved_words where user_id = new.user_id) >= 500 then
    raise exception 'too many saved words' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger saved_words_limit before insert on public.saved_words
  for each row execute function public.check_saved_words_limit();

-- Trigger functions are not for calling directly.
revoke execute on function public.check_result_pace() from public, anon, authenticated;
revoke execute on function public.check_saved_words_limit() from public, anon, authenticated;

-- Row Level Security and grants ---------------------------------------------------------------------------------------

alter table public.word_builder_rounds enable row level security;
alter table public.typing_tests enable row level security;
alter table public.saved_words enable row level security;

create policy "Read own rounds" on public.word_builder_rounds
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own rounds" on public.word_builder_rounds
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Read own tests" on public.typing_tests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own tests" on public.typing_tests
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Read own saved words" on public.saved_words
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own saved words" on public.saved_words
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Remove own saved words" on public.saved_words
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.word_builder_rounds, public.typing_tests, public.saved_words from anon, authenticated;

-- Only the game columns can be sent; user_id always comes from the server, played_at only counts for deferred rows.
grant select on public.word_builder_rounds to authenticated;
grant insert (client_id, played_at, duration_minutes, min_word_length, big_word, daily_date, found_words, missed_count, deferred)
  on public.word_builder_rounds to authenticated;

grant select on public.typing_tests to authenticated;
grant insert (client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, mistakes, deferred)
  on public.typing_tests to authenticated;

grant select, delete on public.saved_words to authenticated;
grant insert (word) on public.saved_words to authenticated;

select private.record_migration('20261215140000_results');

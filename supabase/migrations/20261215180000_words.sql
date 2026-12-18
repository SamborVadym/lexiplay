-- Word Builder's words in the database: the dictionary, the big words and the Ukrainian translations. The game asks
-- for one round at a time (a big word and the words that can be built from it), never the whole list.
-- Everyone may read; nobody writes through the API (words are loaded with supabase/seed/words.sql in the SQL Editor).

create table public.words (
  word text primary key check (word ~ '^[a-z]{2,15}$'),
  -- A word players can score with (the dictionary). Big words are usually not in it themselves.
  is_answer boolean not null default false,
  -- A word a round can be built around.
  is_big boolean not null default false,
  translation_uk text check (translation_uk is null or length(btrim(translation_uk)) between 1 and 200),
  -- For later: an English level (A1-C1) and topics, to pick rounds by level and theme.
  level text check (level is null or level in ('A1', 'A2', 'B1', 'B2', 'C1')),
  topics text[] not null default '{}',
  check (is_answer or is_big)
);

create index words_big on public.words (word) where is_big;

-- Every answer of every big word, worked out ahead of time (see rebuild_round_answers), so a round is one indexed
-- lookup instead of a letter check over the whole dictionary.
create table public.round_answers (
  big_word text not null references public.words (word) on delete cascade,
  word text not null references public.words (word) on delete cascade,
  primary key (big_word, word)
);

alter table public.words enable row level security;
alter table public.round_answers enable row level security;

create policy "Anyone reads words" on public.words for select to anon, authenticated using (true);

revoke all on public.words, public.round_answers from anon, authenticated;
grant select on public.words to anon, authenticated;
-- round_answers is read only through the functions below.

-- Fills round_answers from the words: the game's rule (validateWord / possibleWords): at least 3 letters, not the big
-- word itself, each letter used at most as often as in the big word. Run it after changing words (the seed does).
create function public.rebuild_round_answers()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.round_answers;
  insert into public.round_answers (big_word, word)
  select big.word, answer.word
  from public.words as big
  join public.words as answer
    on answer.is_answer
   and length(answer.word) >= 3
   and answer.word <> big.word
   and public.letters_fit(answer.word, big.word)
  where big.is_big;
$$;

revoke execute on function public.rebuild_round_answers() from public, anon, authenticated;

-- One round: the big word and, unless the browser already has it (`known`), its answers with their translations.
create function public.round_of(p_big_word text, p_known text[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_big_word is null then null
    when p_big_word = any (coalesce(p_known, '{}')) then jsonb_build_object('big_word', p_big_word, 'known', true)
    else jsonb_build_object(
      'big_word', p_big_word,
      'known', false,
      'translation', (select translation_uk from public.words where word = p_big_word),
      'answers', coalesce((
        select jsonb_agg(jsonb_build_object('word', a.word, 'uk', w.translation_uk) order by length(a.word) desc, a.word)
        from public.round_answers as a
        join public.words as w on w.word = a.word
        where a.big_word = p_big_word
      ), '[]'::jsonb)
    )
  end;
$$;

revoke execute on function public.round_of(text, text[]) from public, anon, authenticated;

-- A random round. The pick is from all big words, so players keep seeing new ones; `known` only saves sending answers
-- the browser already has.
create function public.random_round(p_known text[] default '{}')
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select public.round_of((select word from public.words where is_big order by random() limit 1), p_known);
$$;

-- The day's round: the same big word for everyone on that day.
create function public.daily_round(p_day date, p_known text[] default '{}')
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.round_of(
    (
      select word from public.words where is_big order by word
      offset (
        select abs(hashtext(p_day::text)) % greatest(count(*), 1) from public.words where is_big
      )
      limit 1
    ),
    p_known
  );
$$;

grant execute on function public.random_round(text[]) to anon, authenticated;
grant execute on function public.daily_round(date, text[]) to anon, authenticated;

select private.record_migration('20261215180000_words');

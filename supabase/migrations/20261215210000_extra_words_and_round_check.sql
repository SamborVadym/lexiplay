-- 1. Extra words: real words that fit inside a big word but are not in the game's own list. A player's word that is
--    missing from the list may be confirmed by the online dictionary only when it is one of these (so acronyms and
--    names can't get in). They are never answers of a round. Fill them with supabase/seed/extra_words.sql.
-- 2. A saved Word Builder round must hold only words of its big word's round: its answers, or extra words that fit.
--    Without this, anyone could post made-up words to the leaderboards.

alter table public.words add column is_extra boolean not null default false;
alter table public.words drop constraint words_check;
alter table public.words add check (is_answer or is_big or is_extra);

-- True when every word is an answer of the big word's round, or an extra word made of its letters. When the big word
-- is not in the words table (the words were never loaded), there is nothing to check against.
create function public.round_words_ok(p_big_word text, p_words text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.words where word = p_big_word and is_big)
    or not exists (
      select 1
      from unnest(p_words) as found (word)
      where not exists (select 1 from public.round_answers a where a.big_word = p_big_word and a.word = found.word)
        and not exists (
          select 1 from public.words x
          where x.word = found.word and x.is_extra and public.letters_fit(x.word, p_big_word)
        )
    );
$$;

revoke execute on function public.round_words_ok(text, text[]) from public, anon;
grant execute on function public.round_words_ok(text, text[]) to authenticated;

create function public.check_round_words()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.round_words_ok(new.big_word, new.found_words) then
    raise exception 'a found word is not a word of this round' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_round_words() from public, anon, authenticated;

create trigger word_builder_rounds_words before insert on public.word_builder_rounds
  for each row execute function public.check_round_words();

select private.record_migration('20261215210000_extra_words_and_round_check');

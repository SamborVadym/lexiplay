-- Word collection: every word a player has found in a Word Builder round, with when it was first found and how often.
-- It is filled by a trigger on new rounds (and once from the rounds already played), so the browser never writes it.
-- A player reads only their own collection; how many players have each word (its rarity) leaves the database only as
-- a count, never with who they are.

create table public.collected_words (
  user_id uuid not null references public.profiles (id) on delete cascade,
  word text not null check (word ~ '^[a-z]{2,15}$'),
  first_found_at timestamptz not null default now(),
  times_found int not null default 1 check (times_found > 0),
  primary key (user_id, word)
);

create index collected_words_word on public.collected_words (word);

alter table public.collected_words enable row level security;
create policy "Read own collection" on public.collected_words for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.collected_words from anon, authenticated;
grant select on public.collected_words to authenticated;

-- Adds a round's words to its player's collection. The round's words were already checked (check_round_words).
create function public.collect_round_words()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.collected_words as c (user_id, word, first_found_at)
  select distinct new.user_id, found.word, new.played_at
  from unnest(new.found_words) as found (word)
  where found.word ~ '^[a-z]{2,15}$'
  on conflict (user_id, word) do update
    set times_found = c.times_found + 1,
        first_found_at = least(c.first_found_at, excluded.first_found_at);
  return null;
end;
$$;

revoke execute on function public.collect_round_words() from public, anon, authenticated;

create trigger word_builder_rounds_collect after insert on public.word_builder_rounds
  for each row execute function public.collect_round_words();

-- The rounds played before the collection existed.
insert into public.collected_words (user_id, word, first_found_at, times_found)
select r.user_id, found.word, min(r.played_at), count(*)
from public.word_builder_rounds r
cross join lateral (select distinct w from unnest(r.found_words) as u (w)) as found (word)
where found.word ~ '^[a-z]{2,15}$'
group by r.user_id, found.word
on conflict do nothing;

/*
  The caller's collection. Reply: {
    collectors: how many players have collected any word,
    words: [{ word, first (when first found), times, players (how many players have it), uk (translation or null) }],
      newest first
  }
*/
create function public.my_collection()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'collectors', (select count(distinct user_id) from public.collected_words),
    'words', coalesce((
      select jsonb_agg(jsonb_build_object(
        'word', c.word,
        'first', c.first_found_at,
        'times', c.times_found,
        'players', (select count(*) from public.collected_words o where o.word = c.word),
        'uk', (select w.translation_uk from public.words w where w.word = c.word)
      ) order by c.first_found_at desc, c.word)
      from public.collected_words c
      where c.user_id = auth.uid()
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.my_collection() from public, anon;
grant execute on function public.my_collection() to authenticated;

-- "Delete my results" also empties the collection, which is made from them.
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
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261216150000_word_collection');

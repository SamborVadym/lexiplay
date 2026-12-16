-- Cases for the word collection, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: rounds fill the collection: first time found, how often, and how many players have each word
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
alter table public.word_builder_rounds disable trigger word_builder_rounds_pace;
insert into public.word_builder_rounds (user_id, client_id, duration_minutes, min_word_length, big_word, found_words, missed_count, played_at) values
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot','tub'], 0, '2026-12-01'),
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot','blue'], 0, '2026-12-02'),
  ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), 3, 3, 'trouble', array['rot'], 0, '2026-12-03');
alter table public.word_builder_rounds enable trigger word_builder_rounds_pace;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select c -> 'collectors' as collectors,
  (select jsonb_agg(jsonb_build_object('word', w ->> 'word', 'times', w -> 'times', 'players', w -> 'players', 'day', left(w ->> 'first', 10))) from jsonb_array_elements(c -> 'words') w) as words
from public.my_collection() c
-- case: a player sees only their own collected words
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
alter table public.word_builder_rounds disable trigger word_builder_rounds_pace;
insert into public.word_builder_rounds (user_id, client_id, duration_minutes, min_word_length, big_word, found_words, missed_count) values
  ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), 3, 3, 'trouble', array['rot'], 0);
alter table public.word_builder_rounds enable trigger word_builder_rounds_pace;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select count(*) as visible from public.collected_words
-- case: deleting your results empties your collection
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words, missed_count) values (gen_random_uuid(), 3, 3, 'trouble', array['rot'], 0);
select public.delete_my_results();
reset role;
select count(*) as left_over from public.collected_words
-- case: FAIL a player adds a word to their collection
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.collected_words (user_id, word) values ('11111111-1111-1111-1111-111111111111', 'zebra')
-- case: FAIL a signed-out visitor reads a collection
set local role anon;
select public.my_collection()

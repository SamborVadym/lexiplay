-- Cases for English Traps, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: a signed-out visitor gets random active traps, never hidden ones, and at most 20
insert into public.traps (topic, level, prompt, options, correct_index, explanation_uk, example_en)
select 'calque', 'A2', 'Trap number ' || n || ' ___.', array['a', 'b', 'c', 'd'], 0, 'Пояснення.', 'An example.' from generate_series(1, 25) n;
update public.traps set active = false where prompt = 'Trap number 1 ___.';
set local role anon;
select (select count(*) from public.random_traps(10)) as ten,
  (select count(*) from public.random_traps(100)) as capped,
  (select count(*) from public.random_traps(30) where prompt = 'Trap number 1 ___.') as hidden_served,
  (select count(*) from public.traps) as readable
-- case: the seed loads, and loading it twice adds nothing
\i supabase/seed/english_traps.sql
\i supabase/seed/english_traps.sql
select count(*) > 100 as loaded, count(distinct prompt) = count(*) as unique_prompts from public.traps
-- case: FAIL a signed-in player adds a trap
set local role authenticated;
insert into public.traps (topic, level, prompt, options, correct_index, explanation_uk, example_en) values ('calque', 'A2', 'A new trap ___.', array['a', 'b', 'c', 'd'], 0, 'Пояснення.', 'An example.')
-- case: FAIL a trap with an unknown topic
insert into public.traps (topic, level, prompt, options, correct_index, explanation_uk, example_en) values ('idiom', 'A2', 'A new trap ___.', array['a', 'b', 'c', 'd'], 0, 'Пояснення.', 'An example.')

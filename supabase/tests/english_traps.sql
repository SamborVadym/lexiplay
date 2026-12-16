-- Cases for English Traps, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: the seed loads, and loading it twice adds nothing
\i supabase/seed/english_traps.sql
\i supabase/seed/english_traps.sql
select count(*) > 100 as loaded, count(distinct prompt) = count(*) as unique_prompts from public.traps
-- case: FAIL a signed-in player adds a trap
set local role authenticated;
insert into public.traps (topic, level, prompt, options, correct_index, explanation_uk, example_en) values ('calque', 'A2', 'A new trap ___.', array['a', 'b', 'c', 'd'], 0, 'Пояснення.', 'An example.')
-- case: FAIL a trap with an unknown topic
insert into public.traps (topic, level, prompt, options, correct_index, explanation_uk, example_en) values ('idiom', 'A2', 'A new trap ___.', array['a', 'b', 'c', 'd'], 0, 'Пояснення.', 'An example.')

-- case: FAIL a signed-out visitor reads the answers
set local role anon;
select correct_index from public.traps
-- case: FAIL a signed-out visitor asks for random traps with their answers
set local role anon;
select * from public.random_traps(10)

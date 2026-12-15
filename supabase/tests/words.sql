-- Cases for the words migration, run by `npm run test:sql` (see scripts/test-sql.mjs). Each case loads a few words.

-- case: the answers of a big word follow the game's rule
insert into public.words (word, is_answer, is_big, translation_uk) values
  ('trouble', false, true, 'біда'), ('rot', true, false, 'гниль'), ('tub', true, false, 'ванна'),
  ('blue', true, false, 'синій'), ('root', true, false, 'корінь'), ('to', true, false, 'до'), ('table', true, false, 'стіл');
select public.rebuild_round_answers();
select string_agg(word, ',' order by word) as answers from public.round_answers where big_word = 'trouble'
-- case: a signed-out visitor gets a random round with answers and translations
insert into public.words (word, is_answer, is_big, translation_uk) values
  ('trouble', false, true, 'біда'), ('rot', true, false, 'гниль'), ('blue', true, false, 'синій');
select public.rebuild_round_answers();
set local role anon;
select public.random_round() as round
-- case: a round the browser already has comes back without its answers
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false);
select public.rebuild_round_answers();
set local role anon;
select public.random_round(array['trouble']) as round
-- case: the daily round is the same word all day
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('kitchen', false, true), ('rot', true, false);
select public.rebuild_round_answers();
set local role authenticated;
select (public.daily_round('2026-12-15') ->> 'big_word') = (public.daily_round('2026-12-15') ->> 'big_word') as same
-- case: no big words yet: no round
set local role anon;
select public.random_round() is null as empty
-- case: FAIL a visitor adds a word
set local role anon;
insert into public.words (word, is_answer) values ('zzz', true)
-- case: FAIL a player changes a translation
insert into public.words (word, is_answer, translation_uk) values ('rot', true, 'гниль');
set local role authenticated;
update public.words set translation_uk = 'x' where word = 'rot'
-- case: FAIL a visitor reads all answers at once
set local role anon;
select * from public.round_answers
-- case: FAIL a visitor rebuilds the answers
set local role anon;
select public.rebuild_round_answers()
-- case: FAIL a word with capitals
insert into public.words (word, is_answer) values ('Rot', true)
-- case: a big word keeps its definitions, and a visitor can read them
insert into public.words (word, is_answer, is_big, definitions) values ('trouble', false, true, '[{"partOfSpeech": "noun", "text": "A difficulty."}]');
set local role anon;
select definitions -> 0 ->> 'text' as text from public.words where word = 'trouble'
-- case: FAIL three definitions on one word
insert into public.words (word, is_answer, definitions) values ('zzz', true, '[{"a":1},{"a":2},{"a":3}]')
-- case: FAIL definitions that are not a list
insert into public.words (word, is_answer, definitions) values ('zzz', true, '{"a": 1}')

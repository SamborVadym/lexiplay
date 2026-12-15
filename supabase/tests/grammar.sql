-- Cases for the grammar quiz migration, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: a question needs four different options
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
select count(*) from public.grammar_questions
-- case: FAIL a question with a repeated option
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['an','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')
-- case: FAIL a question with three options
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')
-- case: FAIL a correct answer that is not one of the four
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 4, 'Перед голосним — an.', 'Use an before a vowel sound.')
-- case: FAIL a level that is not A1 to C1
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'D1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')
-- case: FAIL a topic that is not a slug
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('Present Perfect!', 'B1', 'I ___ there twice.', array['go','went','have been','am going'], 2, 'Досвід — Present Perfect.', 'Experience takes the present perfect.')
-- case: FAIL the same sentence twice, even with other case and spaces
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en) values
 ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.'),
 ('articles', 'A1', '  i HAVE ___ apple. ', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')

-- case: anyone reads active questions, but not hidden ones
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en, active) values
 ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.', true),
 ('to-be', 'A1', 'I ___ a student.', array['am','is','are','be'], 0, 'З I вживаємо am.', 'Use am with I.', false);
set local role anon;
select count(*) from public.grammar_questions
-- case: FAIL a signed-in player adds a question
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')
-- case: FAIL a signed-in player changes a question
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.grammar_questions set correct_index = 0
-- case: FAIL a signed-out visitor adds a question
set local role anon;
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.')

-- case: random questions come from the level and the one below, and only active ones
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en, active)
select 't' || n, (array['A1','A2','B1','B2','C1'])[1 + n % 5], 'Question number ' || n || ' ___', array['a','b','c','d'], n % 4, 'Правило ' || n, 'Rule ' || n, n % 7 <> 0
from generate_series(1, 60) as n;
set local role anon;
select count(*) as rows, bool_and(level in ('B1', 'B2')) as in_window from public.random_grammar_questions('B2', 10)
-- case: a quiz mixes the level with the one below it
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
select 't' || n, (array['B1','B2'])[1 + n % 2], 'Question number ' || n || ' ___', array['a','b','c','d'], 0, 'Правило ' || n, 'Rule ' || n
from generate_series(1, 40) as n;
set local role anon;
select count(*) filter (where level = 'B1') > 0 as has_below, count(*) filter (where level = 'B2') > 0 as has_level
from generate_series(1, 5) as run, lateral public.random_grammar_questions('B2', 10)
-- case: it never returns more than asked, at most 20, and never a hidden question
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en, active)
select 't' || n, 'A1', 'Question number ' || n || ' ___', array['a','b','c','d'], 0, 'Правило ' || n, 'Rule ' || n, n % 2 = 0
from generate_series(1, 60) as n;
set local role anon;
select (select count(*) from public.random_grammar_questions('A1', 100)) as capped,
       (select count(*) from public.random_grammar_questions('A1', 0)) as at_least_one,
       (select count(*) from public.random_grammar_questions('A1', 30) where prompt = 'Question number 1 ___') as hidden_ones
-- case: a level with too few questions is topped up from the nearest ones
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en) values
 ('t1', 'C1', 'Only C1 one ___', array['a','b','c','d'], 0, 'Правило 1', 'Rule 1'),
 ('t2', 'B2', 'Only B2 one ___', array['a','b','c','d'], 0, 'Правило 2', 'Rule 2'),
 ('t3', 'A1', 'Only A1 one ___', array['a','b','c','d'], 0, 'Правило 3', 'Rule 3');
select array_agg(level order by level) as levels from public.random_grammar_questions('C1', 3)
-- case: FAIL an unknown level
select * from public.random_grammar_questions('Z9', 10)

-- case: a signed-in player gets questions they have not seen first
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
select 't' || n, 'A1', 'Question number ' || n || ' ___', array['a','b','c','d'], 0, 'Правило ' || n, 'Rule ' || n
from generate_series(1, 20) as n;
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table first_round on commit drop as select id from public.random_grammar_questions('A1', 10);
create temp table second_round on commit drop as select id from public.random_grammar_questions('A1', 10);
select (select count(*) from first_round) as first_count,
       (select count(*) from second_round where id in (select id from first_round)) as repeated
-- case: a signed-out visitor's quiz is not recorded
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
set local role anon;
create temp table served on commit drop as select id from public.random_grammar_questions('A1', 10);
reset role;
select (select count(*) from served) as served, (select count(*) from public.grammar_seen) as recorded
-- case: FAIL a player reads what others have seen
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
set local role authenticated;
select * from public.grammar_seen

-- case: a signed-in player reports a mistake
insert into public.grammar_questions (id, topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason, comment) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'typo', 'Looks wrong');
reset role;
select user_id, reason from public.grammar_question_reports
-- case: FAIL a report in someone else's name
insert into public.grammar_questions (id, topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, user_id, reason) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'typo')
-- case: FAIL a second report of the same question by the same person
insert into public.grammar_questions (id, topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'typo');
insert into public.grammar_question_reports (question_id, reason) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'other')
-- case: FAIL a report with an unknown reason
insert into public.grammar_questions (id, topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'rude')
-- case: FAIL a signed-out visitor sends a report
insert into public.grammar_questions (id, topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'articles', 'A1', 'I have ___ apple.', array['a','an','the','two'], 1, 'Перед голосним — an.', 'Use an before a vowel sound.');
set local role anon;
insert into public.grammar_question_reports (question_id, reason) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'typo')
-- case: FAIL a player reads the reports
set local role authenticated;
select * from public.grammar_question_reports

-- Cases for the input checks, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: names in Latin, Ukrainian, with accents, apostrophes and hyphens are fine
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set first_name = 'Анна-Марія', last_name = 'О’Коннор';
update public.profiles set first_name = 'Zoë', last_name = 'Łukasz Wójcik';
update public.profiles set first_name = 'Ольга', last_name = 'D''Arcy';
select first_name, last_name from public.profiles
-- case: FAIL a name with an emoji
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set first_name = 'Anna 😀'
-- case: FAIL a name with markup
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set last_name = '<b>Anna</b>'
-- case: FAIL a name with spaces at the end
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set first_name = 'Anna '
-- case: FAIL a name of only hyphens
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set first_name = '---'
-- case: FAIL a reserved nickname, whatever the case
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set nickname = 'Admin'
-- case: an ordinary nickname is fine
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set nickname = 'admin_olena';
select nickname from public.profiles
-- case: FAIL a 21st report in a day
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
  select 'articles', 'A1', 'Question number ' || n, array['a','an','the','two'], 1, 'Пояснення.', 'Explanation.'
  from generate_series(1, 21) as n;
insert into public.grammar_question_reports (question_id, user_id, reason)
  select id, '11111111-1111-1111-1111-111111111111', 'typo' from qs limit 20;
create temporary table qs on commit drop as select id from public.grammar_questions order by id;
grant select on qs to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason)
  select id, 'typo' from qs offset 20 limit 1
-- case: FAIL a report comment of only spaces
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
  select 'articles', 'A1', 'Question number ' || n, array['a','an','the','two'], 1, 'Пояснення.', 'Explanation.'
  from generate_series(1, 21) as n;
create temporary table qs on commit drop as select id from public.grammar_questions order by id;
grant select on qs to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason, comment)
  select id, 'other', '   ' from qs limit 1
-- case: 20 reports in a day are fine
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.grammar_questions (topic, level, prompt, options, correct_index, explanation_uk, explanation_en)
  select 'articles', 'A1', 'Question number ' || n, array['a','an','the','two'], 1, 'Пояснення.', 'Explanation.'
  from generate_series(1, 21) as n;
create temporary table qs on commit drop as select id from public.grammar_questions order by id;
grant select on qs to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.grammar_question_reports (question_id, reason, comment)
  select id, 'typo', 'A typo here' from qs limit 20

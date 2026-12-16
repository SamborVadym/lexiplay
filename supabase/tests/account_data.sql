-- Cases for deleting your results and your account, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: deleting your results removes only yours, and keeps your saved words
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
alter table public.typing_tests disable trigger user;
insert into public.typing_tests (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy) values
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 60, 'paragraphs', false, 50, 50, 95),
  ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), 60, 'paragraphs', false, 40, 40, 95);
insert into public.saved_words (user_id, word) values ('11111111-1111-1111-1111-111111111111', 'trouble');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.delete_my_results();
reset role;
select (select count(*) from public.typing_tests where user_id = '11111111-1111-1111-1111-111111111111') as mine,
  (select count(*) from public.typing_tests where user_id = '22222222-2222-2222-2222-222222222222') as theirs,
  (select count(*) from public.saved_words) as saved
-- case: deleting your account removes your profile and everything in it, and nobody else's
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
alter table public.typing_tests disable trigger user;
insert into public.typing_tests (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy) values
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 60, 'paragraphs', false, 50, 50, 95);
insert into public.saved_words (user_id, word) values ('11111111-1111-1111-1111-111111111111', 'trouble');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.delete_my_account();
reset role;
select (select count(*) from auth.users) as users, (select count(*) from public.profiles) as profiles,
  (select count(*) from public.typing_tests) as tests, (select count(*) from public.saved_words) as saved
-- case: FAIL a signed-out visitor deletes results
set local role anon;
select public.delete_my_results()
-- case: FAIL a signed-out visitor deletes an account
set local role anon;
select public.delete_my_account()
-- case: FAIL results still can't be deleted one by one
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
delete from public.typing_tests

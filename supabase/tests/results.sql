-- Cases for the results migration, run by `npm run test:sql` (see scripts/test-sql.mjs).
-- Each case signs in as a test user by setting the role and the JWT subject, as Supabase does for an API request.

-- case: a signed-in player saves a valid round; user, count and time come from the server
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words) values (gen_random_uuid(), 3, 3, 'trouble', '{rot,tub,blue}');
select words_found, user_id, played_at is not null as t from public.word_builder_rounds
-- case: FAIL word with a letter not in big word
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words) values (gen_random_uuid(), 3, 3, 'trouble', '{rotx}')
-- case: FAIL letter used twice but once in big word
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words) values (gen_random_uuid(), 3, 3, 'trouble', '{root}')
-- case: FAIL word shorter than min
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words) values (gen_random_uuid(), 3, 4, 'trouble', '{rot}')
-- case: FAIL second round too soon
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word) values (gen_random_uuid(), 1, 3, 'trouble');
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word) values (gen_random_uuid(), 1, 3, 'trouble')
-- case: deferred rows are not paced, and sending one twice adds it once
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values ('22222222-2222-2222-2222-222222222222', 30, 'paragraphs', true, 50, 55, 97, true), (gen_random_uuid(), 30, 'paragraphs', true, 60, 61, 98, true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values ('22222222-2222-2222-2222-222222222222', 30, 'paragraphs', true, 50, 55, 97, true) on conflict (user_id, client_id) do nothing;
select count(*) from public.typing_tests
-- case: FAIL client sets user_id
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true)
-- case: FAIL a live typing test written by the browser (only a checked run writes one)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy) values (gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97)
-- case: FAIL implausible wpm
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values (gen_random_uuid(), 30, 'paragraphs', true, 400, 400, 97, true)
-- case: FAIL update a result
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values (gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true);
update public.typing_tests set wpm = 200
-- case: others' rows are invisible, own saved words add and remove
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('33333333-3333-3333-3333-333333333333');
set local role authenticated; select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
insert into public.saved_words (word) values ('trouble'), ('blue');
delete from public.saved_words where word = 'blue';
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select (select count(*) from public.saved_words) as mine
-- case: FAIL anon reads results
set local role anon;
select * from public.word_builder_rounds
-- case: a player changes their preferences and the leaderboard switch
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set preferences = '{"theme":"light"}', show_on_leaderboards = false;
select preferences, show_on_leaderboards from public.profiles
-- case: FAIL preferences must be an object
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set preferences = '[1]'
-- case: a deferred row keeps its time, clamped to the last week
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (played_at, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values (now() - interval '2 days', gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true), (now() - interval '30 days', gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true), (now() + interval '3 days', gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true);
select round(extract(epoch from now() - played_at) / 86400) as days_ago from public.typing_tests order by 1
-- case: the profile's totals and records count every result
alter table public.word_builder_rounds disable trigger user;
alter table public.typing_tests disable trigger user;
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
insert into public.word_builder_rounds (user_id, client_id, duration_minutes, min_word_length, big_word, found_words, played_at)
values ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot','tub','blue'], now() - interval '3 hours'),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot'], now() - interval '2 hours'),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 1, 3, 'trouble', array['rot','tub'], now() - interval '1 hours'),
       ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), 3, 3, 'trouble', array['rot','tub','blue','tube'], now());
insert into public.typing_tests (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy)
values ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 60, 'paragraphs', false, 70, 72, 98),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 60, 'paragraphs', false, 85, 86, 99),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 30, 'paragraphs', false, 60, 61, 97);
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.my_totals() as totals

-- case: the activity days count a player's own rounds and tests per local day
alter table public.word_builder_rounds disable trigger user;
alter table public.typing_tests disable trigger user;
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
insert into public.word_builder_rounds (user_id, client_id, duration_minutes, min_word_length, big_word, found_words, played_at)
values ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot'], now() - interval '1 hour'),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot'], now() - interval '2 hours'),
       ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot'], now() - interval '500 days'),
       ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), 3, 3, 'trouble', array['rot'], now());
insert into public.typing_tests (user_id, client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy)
values ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 60, 'paragraphs', false, 70, 72, 98);
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.my_activity('UTC') as activity

-- case: FAIL the activity days refuse an unknown time zone
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.my_activity('Mars/Olympus')

-- case: FAIL the activity days refuse a signed-out visitor
set local role anon;
select public.my_activity('UTC')

-- Cases for server-checked Typing Speed Test runs (20261218120000_typing_runs.sql), run by `npm run test:sql`.
-- Every case builds its texts with `words(n)`: n distinct words like "wab12" (about 6 letters each), so 150 words is
-- about 1,000 letters and 400 words about 2,800.

-- case: a finished run writes the result itself, from the typed letters and its own clock
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table reply on commit drop as
  select public.finish_typing_run((select id from run), left((select t from words), 300), 310, 10) as r;
grant select on reply to authenticated;
reset role;
select r ->> 'wpm' as wpm, r ->> 'raw_wpm' as raw_wpm, r ->> 'accuracy' as accuracy, r ->> 'mistakes' as mistakes,
  (select count(*) from public.typing_tests where not deferred and session_id = (select id from run) and client_id = (select id from run)) as stored
from reply

-- case: finishing again returns the same result and adds nothing
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', false, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table first on commit drop as select public.finish_typing_run((select id from run), left((select t from words), 300), 300, 0) as r;
grant select on first to authenticated;
select (public.finish_typing_run((select id from run), left((select t from words), 600), 300, 0)) = (select r from first) as same_result,
  (select count(*) from public.typing_tests) as tests

-- case: a text typed early at a human speed finishes the test (timed from the end of the countdown)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 150) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'punctuation', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '61 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select (public.finish_typing_run((select id from run), (select t from words), length((select t from words)), 0) ->> 'wpm')::numeric between 150 and 250 as human_speed

-- case: FAIL a test whose time is not up
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
select public.finish_typing_run((select id from run), left((select t from words), 100), 100, 0)

-- case: FAIL a whole text "typed" faster than a person can
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 400) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), (select t from words), length((select t from words)), 0)

-- case: FAIL a whole text typed in a few seconds
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 150) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '5 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), (select t from words), length((select t from words)), 0)

-- case: FAIL typed letters that are not the text, with "stop on error" on
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), repeat('#', 300), 300, 0)

-- case: wrong letters are kept (and counted) with "stop on error" off
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', false, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select (r ->> 'wpm')::numeric as wpm, (r ->> 'raw_wpm')::numeric as raw_wpm, (r ->> 'accuracy')::numeric as accuracy
from (select public.finish_typing_run((select id from run), left((select t from words), 200) || repeat('#', 100), 300, 100) as r) as x

-- case: FAIL mistakes that don't add up (100 wrong letters typed, none counted)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', false, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), left((select t from words), 200) || repeat('#', 100), 300, 0)

-- case: FAIL fewer keys than letters typed
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), left((select t from words), 300), 120, 0)

-- case: FAIL a run that went quiet for more than two minutes
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '500 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), left((select t from words), 300), 300, 0)

-- case: FAIL a run's result for someone else's run
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.finish_typing_run((select id from run), left((select t from words), 300), 300, 0)

-- case: starting a new run abandons the one before it
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table first on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words));
reset role;
select count(*) filter (where finished_at is null) as open_runs, count(*) as runs from public.typing_runs

-- case: FAIL a signed-out visitor starts a run
set local role anon;
select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, repeat('word ', 200))

-- case: FAIL a text too short to be a test
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, 'The quick brown fox.')

-- case: FAIL an easy text made of one repeated word
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, repeat('the cat sat ', 100))

-- case: FAIL a text with letters the game never shows
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words) || ' <script>')

-- case: FAIL a test length the game doesn't have
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run(gen_random_uuid(), 5, 'paragraphs', true, (select t from words))

-- case: FAIL a player writes a run directly
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_runs (user_id, duration_s, variant, stop_on_error, text)
values ('11111111-1111-1111-1111-111111111111', 60, 'paragraphs', true, repeat('word ', 200))

-- case: FAIL a signed-out visitor reads runs
set local role anon;
select * from public.typing_runs

-- case: FAIL a player links their own test to a run (session_id is not theirs to set)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred, session_id)
values (gen_random_uuid(), 30, 'paragraphs', true, 50, 55, 97, true, gen_random_uuid())

-- case: FAIL a player calls the pace trigger function directly
set local role authenticated;
select public.check_result_pace()

-- case: FAIL a player calls the text check directly
set local role authenticated;
select public.typing_text_ok('text')

-- case: only checked tests reach the leaderboard; ones sent later and live ones from before don't
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.typing_tests (client_id, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred)
values (gen_random_uuid(), 60, 'paragraphs', true, 120, 121, 99, true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), left((select t from words), 300), 300, 0);
reset role;
select score from public.board_scores('typing-test', '-infinity', 'infinity', 60, 0)

-- case: deleting your results takes your runs and their tests
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temp table run on commit drop as select public.start_typing_run(gen_random_uuid(), 60, 'paragraphs', true, (select t from words)) as id;
grant select on run to authenticated;
reset role;
update public.typing_runs set started_at = now() - interval '66 seconds';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.finish_typing_run((select id from run), left((select t from words), 300), 300, 0);
select public.delete_my_results();
reset role;
select (select count(*) from public.typing_runs) as runs, (select count(*) from public.typing_tests) as tests

-- case: the browser names its run, and the name comes back
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 60, 'paragraphs', true, (select t from words)) = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' as named

-- case: FAIL a run name that is already taken
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
create temp table words on commit drop as
  select string_agg('w' || chr(97 + n % 26) || chr(97 + (n / 26) % 26) || n, ' ' order by n) as t from generate_series(1, 200) as n;
grant select on words to authenticated;
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.start_typing_run('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 60, 'paragraphs', true, (select t from words));
select public.start_typing_run('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 60, 'paragraphs', true, (select t from words))

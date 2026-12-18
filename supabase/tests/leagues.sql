-- Cases for weekly leagues, run by `npm run test:sql` (see scripts/test-sql.mjs).
-- Typing tests are inserted with the pace check off, so their times can be set: a 90 wpm test at 100% is 30 points.

-- case: points are capped at 300 a day, and rows sent later don't count
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
alter table public.typing_tests disable trigger user;
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred)
select '11111111-1111-1111-1111-111111111111', gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 hour' + n * interval '1 minute',
  60, 'paragraphs', false, 90, 90, 100, n > 12
from generate_series(1, 15) n;
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 day 1 hour', 60, 'paragraphs', false, 90, 90, 100, false),
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') - interval '1 hour', 60, 'paragraphs', false, 90, 90, 100, false);
select public.league_points('11111111-1111-1111-1111-111111111111', public.kyiv_week()) as points
-- case: right answers in a Grammar Quiz run are league points (4 right of 5 answered is 4 points)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.grammar_runs (user_id, started_at, served, answered, correct, streak, best)
select '11111111-1111-1111-1111-111111111111', (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 hour',
  array_agg(gen_random_uuid()), 5, 4, 2, 2 from generate_series(1, 5);
select public.league_points('11111111-1111-1111-1111-111111111111', public.kyiv_week()) as points
-- case: players join a group with points; the hidden one sees only their points; the gap to the promotion zone
insert into auth.users (id) select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 8) n;
update public.profiles set nickname = 'Player_' || right(id::text, 1);
update public.profiles set show_on_leaderboards = false where id = '00000000-0000-0000-0000-000000000008';
alter table public.typing_tests disable trigger user;
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred)
select ('00000000-0000-0000-0000-00000000000' || n)::uuid, gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 hour',
  60, 'paragraphs', false, 30 + n * 3, 30 + n * 3, 100, false
from generate_series(1, 8) n;
set local role authenticated;
create temporary table seen (n int, league jsonb) on commit drop;
do $$ begin
  for i in 1..8 loop
    perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || i, true);
    insert into seen values (i, public.my_league());
  end loop;
end $$;
select n, league ->> 'points' as points, league ->> 'tier' as tier, league ->> 'place' as place, league ->> 'size' as size,
  league ->> 'promote' as promote, league ->> 'to_promotion' as to_promotion, league ->> 'hidden' as hidden,
  jsonb_array_length(league -> 'group') as shown
from seen where n in (1, 6, 7, 8) order by n
-- case: a finished week moves the top 5 up and the bottom 5 down, and the next week starts at the new tier
insert into auth.users (id) select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid from generate_series(1, 12) n;
insert into public.league_members (week, user_id, tier, group_no, joined_at)
select public.kyiv_week() - 7, ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 1, 1, now() - interval '8 days' + n * interval '1 minute'
from generate_series(1, 12) n;
alter table public.typing_tests disable trigger user;
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, gen_random_uuid(), ((public.kyiv_week() - 7)::timestamp at time zone 'Europe/Kyiv') + interval '1 hour',
  60, 'paragraphs', false, 100 - n * 5, 100 - n * 5, 100, false
from generate_series(1, 12) n;
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy, deferred) values
  ('00000000-0000-0000-0000-000000000001', gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 hour', 60, 'paragraphs', false, 60, 60, 100, false),
  ('00000000-0000-0000-0000-000000000012', gen_random_uuid(), (public.kyiv_week()::timestamp at time zone 'Europe/Kyiv') + interval '1 hour', 60, 'paragraphs', false, 60, 60, 100, false);
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
create temporary table first on commit drop as select public.my_league() as league;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000012', true);
create temporary table last on commit drop as select public.my_league() as league;
reset role;
select (select string_agg(move, ',' order by place) from public.league_history) as moves,
  (select league ->> 'tier' from first) as first_tier_now, (select league -> 'history' -> 0 ->> 'move' from first) as first_move,
  (select league ->> 'tier' from last) as last_tier_now
-- case: FAIL a signed-out visitor reads a league
set local role anon;
select public.my_league()
-- case: FAIL a player adds themselves to a league
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.league_members (week, user_id, tier, group_no) values (public.kyiv_week(), '11111111-1111-1111-1111-111111111111', 3, 1)

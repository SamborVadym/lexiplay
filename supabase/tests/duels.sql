-- Cases for duels, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: a duel hides the word and the other side until both have played, and the longer word breaks a tie
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false), ('tub', true, false), ('blue', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
update public.profiles set nickname = 'Ann_A' where id = '11111111-1111-1111-1111-111111111111';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
create temporary table seen (n int, view jsonb) on commit drop;
insert into seen select 1, public.get_duel((select id from duel));
create temporary table turn on commit drop as select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid as id;
select public.submit_word((select id from turn), 'rot');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
insert into seen select 2, public.join_duel((select id from duel));
truncate turn;
insert into turn select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid;
select public.submit_word((select id from turn), 'blue');
select public.finish_session((select id from turn));
insert into seen select 3, public.get_duel((select id from duel));
select n, view ->> 'status' as status, view ->> 'me' as me, view ? 'big_word' and view ->> 'big_word' is not null as word_shown,
  view -> 'creator' ->> 'name' as creator, view -> 'theirs' as theirs, view ->> 'winner' as winner
from seen order by n
-- case: a duel's rounds count for the players but never on the public leaderboard
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table turn on commit drop as select (public.start_duel_turn(public.create_duel()) ->> 'session')::uuid as id;
select public.submit_word((select id from turn), 'rot');
select public.finish_session((select id from turn));
select (select string_agg(mode, ',') from public.word_builder_rounds) as rounds, public.leaderboard('word-builder', 'all', 3, 3) ->> 'total' as on_board
-- case: the first other player to open the link becomes the opponent; a third player only sees it
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('33333333-3333-3333-3333-333333333333');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select public.join_duel((select id from duel)) ->> 'me' as creator_opens;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
select v ->> 'me' as third, v ->> 'status' as status, v -> 'mine' as mine from public.join_duel((select id from duel)) v
-- case: a signed-out visitor sees who sent the duel, and an unanswered duel expires after 7 days
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
update public.profiles set nickname = 'Ann_A' where id = '11111111-1111-1111-1111-111111111111';
insert into public.duels (id, creator, big_word, created_at) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'trouble', now() - interval '8 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'trouble', now());
set local role anon;
select public.get_duel('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') ->> 'status' as old, public.get_duel('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') -> 'creator' ->> 'name' as sender,
  public.get_duel('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') ->> 'big_word' as word, public.get_duel('cccccccc-cccc-cccc-cccc-cccccccccccc') is null as missing
-- case: FAIL a turn is played only once
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select public.finish_session((public.start_duel_turn((select id from duel)) ->> 'session')::uuid);
select public.start_duel_turn((select id from duel))
-- case: FAIL someone else's duel can't be played
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('33333333-3333-3333-3333-333333333333');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
select public.start_duel_turn((select id from duel))
-- case: FAIL a player reads a duel's word from the table
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.create_duel();
select big_word from public.duels
-- case: FAIL more than 20 duels a day
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.create_duel() from generate_series(1, 21)
-- case: past the deadline, a player who played beats one who didn't
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select public.finish_session((public.start_duel_turn((select id from duel)) ->> 'session')::uuid);
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
reset role;
update public.duels set joined_at = now() - interval '25 hours', created_at = now() - interval '26 hours';
set local role authenticated;
select v ->> 'status' as status, v ->> 'winner' as winner, v -> 'theirs' ->> 'turn' as creator_turn from public.get_duel((select id from duel)) v
-- case: a rematch has the same players and a new word, and both get the same one; the record counts results
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false), ('tub', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
create temporary table turn on commit drop as select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid as id;
select public.submit_word((select id from turn), 'rot');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select public.finish_session((public.start_duel_turn((select id from duel)) ->> 'session')::uuid);
reset role;
insert into public.words (word, is_answer, is_big) values ('teacher', false, true);
set local role authenticated;
create temporary table again on commit drop as select public.rematch_duel((select id from duel)) as id;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.rematch_duel((select id from duel)) = (select id from again) as same_rematch,
  public.get_duel((select id from duel)) ->> 'rematch' = (select id from again)::text as linked,
  (select d.creator = '22222222-2222-2222-2222-222222222222' and d.opponent = '11111111-1111-1111-1111-111111111111' from public.duels d where d.id = (select id from again)) as players_kept,
  public.get_duel((select id from again)) ->> 'status' as rematch_status,
  r ->> 'won' as won, r ->> 'lost' as lost, r ->> 'drawn' as drawn,
  (select x ->> 'outcome' || ' ' || (x ->> 'mine') || ':' || (x ->> 'theirs') from jsonb_array_elements(r -> 'recent') x where x ->> 'id' = (select id from duel)::text) as first
from public.my_duel_record() r
-- case: FAIL a rematch before the duel is over
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select public.rematch_duel((select id from duel))
-- case: the duel list says whose turn it is
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
create temporary table seen (n int, item jsonb) on commit drop;
insert into seen select 1, public.my_duel_record() -> 'recent' -> 0;
select public.finish_session((public.start_duel_turn((select id from duel)) ->> 'session')::uuid);
insert into seen select 2, public.my_duel_record() -> 'recent' -> 0;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
insert into seen select 3, public.my_duel_record() -> 'recent' -> 0;
select n, item ->> 'status' as status, item ->> 'my_turn' as my_turn from seen order by n
-- case: all duels a page at a time, filtered, with the totals and the duels waiting for your move
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
update public.profiles set nickname = 'Bob_B' where id = '22222222-2222-2222-2222-222222222222';
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table made on commit drop as select n, public.create_duel() as id from generate_series(1, 3) n;
-- The first one is decided: both played, nobody found a word (a draw); the second waits for Bob, the third for anyone.
select public.finish_session((public.start_duel_turn((select id from made where n = 1)) ->> 'session')::uuid);
select public.finish_session((public.start_duel_turn((select id from made where n = 2)) ->> 'session')::uuid);
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from made where n = 1));
select public.finish_session((public.start_duel_turn((select id from made where n = 1)) ->> 'session')::uuid);
select public.join_duel((select id from made where n = 2));
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.my_duels('all', 2, 0) - 'items' as totals,
  jsonb_array_length(public.my_duels('all', 2, 0) -> 'items') as first_page,
  jsonb_array_length(public.my_duels('all', 2, 2) -> 'items') as second_page,
  public.my_duels('waiting') ->> 'total' as waiting,
  public.my_duels('finished') -> 'items' -> 0 ->> 'outcome' as finished,
  public.my_duels('finished') -> 'items' -> 0 -> 'opponent' ->> 'name' as opponent
-- case: FAIL an unknown filter
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.my_duels('mine')
-- case: FAIL a signed-out visitor lists duels
set local role anon;
select public.my_duels()
-- case: the maker cancels a duel nobody joined; its turn goes, the round stays
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select public.finish_session((public.start_duel_turn((select id from duel)) ->> 'session')::uuid);
select public.cancel_duel((select id from duel));
reset role;
select (select count(*) from public.duels) as duels, (select count(*) from public.challenge_sessions) as turns,
  (select count(*) from public.word_builder_rounds) as rounds
-- case: FAIL cancelling a duel someone joined
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.cancel_duel((select id from duel))
-- case: FAIL cancelling someone else's duel
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.cancel_duel((select id from duel))
-- case: a duel stays for the other player when one player deletes their account, who is then a deleted player
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false), ('tub', true, false), ('blue', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
create temporary table turn on commit drop as select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid as id;
select public.submit_word((select id from turn), 'rot');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
truncate turn;
insert into turn select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid;
select public.submit_word((select id from turn), 'blue');
select public.submit_word((select id from turn), 'tub');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.delete_my_account();
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
create temporary table seen on commit drop as select public.get_duel((select id from duel)) as view, public.my_duels() as list, public.my_duel_record() as record;
select view ->> 'status' as status, view ->> 'winner' as winner, view -> 'creator' as creator, view -> 'theirs' -> 'words' as their_words,
  list -> 'items' -> 0 -> 'opponent' as listed_as, list ->> 'won' as won, record -> 'recent' -> 0 -> 'opponent' as recorded_as from seen
-- case: a duel nobody else can see goes with its last player: one nobody joined, or one whose other player left earlier
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('33333333-3333-3333-3333-333333333333');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.create_duel();
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
create temporary table joined on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
select public.join_duel((select id from joined));
select public.finish_session((public.start_duel_turn((select id from joined)) ->> 'session')::uuid);
reset role;
create temporary table counts (step text, duels bigint, turns bigint) on commit drop;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
insert into counts select 'unjoined duel gone', count(*), count(*) from public.duels;
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
insert into counts select 'second player played', count(*), (select count(*) from public.challenge_sessions) from public.duels;
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';
insert into counts select 'nobody left', count(*), (select count(*) from public.challenge_sessions) from public.duels;
select * from counts
-- case: a duel whose player left can't be joined by someone else
insert into public.words (word, is_answer, is_big) values ('trouble', false, true);
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('33333333-3333-3333-3333-333333333333');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
select public.delete_my_account();
select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
select v ->> 'me' as me, v ->> 'status' as status, v -> 'opponent' as opponent from public.join_duel((select id from duel)) v

-- case: a duel stays for the other player when one player deletes their results, and stays in their own list
insert into public.words (word, is_answer, is_big) values ('trouble', false, true), ('rot', true, false), ('tub', true, false), ('blue', true, false);
select public.rebuild_round_answers();
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
create temporary table duel on commit drop as select public.create_duel() as id;
create temporary table turn on commit drop as select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid as id;
select public.submit_word((select id from turn), 'rot');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
select public.join_duel((select id from duel));
truncate turn;
insert into turn select (public.start_duel_turn((select id from duel)) ->> 'session')::uuid;
select public.submit_word((select id from turn), 'blue');
select public.submit_word((select id from turn), 'tub');
select public.finish_session((select id from turn));
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.delete_my_results();
create temporary table mine on commit drop as select public.get_duel((select id from duel)) as view, public.my_duels() as list;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', true);
create temporary table seen on commit drop as select public.get_duel((select id from duel)) as view;
select (select view ->> 'status' from seen) as status, (select view ->> 'winner' from seen) as winner,
  (select view -> 'theirs' -> 'words' from seen) as their_words, (select list ->> 'total' from mine) as mine_listed,
  (select view -> 'creator' ->> 'deleted' from seen) as creator_deleted

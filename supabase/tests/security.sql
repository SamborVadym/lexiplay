-- Cases for the security migration, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: people who hide themselves from leaderboards are not listed, and a first name is shown only if allowed
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'), ('33333333-3333-3333-3333-333333333333'), ('44444444-4444-4444-4444-444444444444');
update public.profiles set nickname = 'Olena_K', first_name = 'Olena' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set nickname = 'Hidden_One', show_on_leaderboards = false where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set first_name = 'Taras' where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set first_name = 'Ira', preferences = '{"publicFirstName": true}' where id = '44444444-4444-4444-4444-444444444444';
set local role authenticated; select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', true);
select id, public_name from public.public_profiles order by id
-- case: FAIL a signed-out visitor reads public profiles
set local role anon;
select * from public.public_profiles
-- case: you count only your own photo files
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
insert into storage.objects (bucket_id, name) values ('avatars', '22222222-2222-2222-2222-222222222222/a.webp'), ('avatars', '11111111-1111-1111-1111-111111111111/a.webp');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select public.avatar_file_count('11111111-1111-1111-1111-111111111111') as mine, public.avatar_file_count('22222222-2222-2222-2222-222222222222') as theirs
-- case: FAIL a signed-out visitor calls a helper function through the API
set local role anon;
select public.letters_fit('rot', 'trouble')
-- case: a signed-in player can still save a round (the checks use the helper functions)
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
insert into public.word_builder_rounds (client_id, duration_minutes, min_word_length, big_word, found_words)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 3, 'trouble', array['rot', 'tub']);
select words_found from public.word_builder_rounds
-- case: the leaderboard indexes skip rows sent later
select indexdef like '%WHERE (NOT deferred)%' as board_skips_deferred from pg_indexes where indexname = 'typing_tests_board'

-- case: FAIL a visitor calls the new-user trigger function directly
set local role anon;
select public.handle_new_user();

-- case: a profile still gets created for a new user after the revoke
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000aa');
select count(*) = 1 as profile_created from public.profiles where id = '00000000-0000-0000-0000-0000000000aa';

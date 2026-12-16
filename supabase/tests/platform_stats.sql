-- Cases for the platform summary, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: the summary counts players, rounds, tests, words and who played in the last day
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
alter table public.word_builder_rounds disable trigger user;
alter table public.typing_tests disable trigger user;
insert into public.word_builder_rounds (user_id, client_id, duration_minutes, min_word_length, big_word, found_words) values
  ('11111111-1111-1111-1111-111111111111', gen_random_uuid(), 3, 3, 'trouble', array['rot', 'tub', 'blue']);
insert into public.typing_tests (user_id, client_id, played_at, duration_s, variant, stop_on_error, wpm, raw_wpm, accuracy) values
  ('22222222-2222-2222-2222-222222222222', gen_random_uuid(), now() - interval '3 days', 60, 'paragraphs', false, 50, 50, 95);
select public.refresh_platform_stats();
set local role anon;
select public.platform_summary() - 'updated_at' as summary
-- case: FAIL a visitor reads the table directly
set local role anon;
select * from public.platform_stats
-- case: FAIL a visitor refreshes the summary
set local role authenticated;
select public.refresh_platform_stats()

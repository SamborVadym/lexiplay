-- ONE-TIME backfill for a database that had these migrations applied by hand before the migration log existed.
-- Order: 1) run migrations/20261215090000_migration_log.sql  2) delete the lines below for migrations you did NOT run
-- (only the ones you are sure about stay)  3) run this file  4) run migration_status.sql to see what is pending.
-- Two files were renamed after being committed (keep_duels_on_delete_results was ...100000, typing_runs was ...120000):
-- if you ran them under the old name, keep their lines here anyway; the content is the same.
-- Safe to run twice. Never add new migrations here: they record themselves.
insert into private.schema_migrations (version, name) values
  ('20261215100000', '20261215100000_profiles'),
  ('20261215110000', '20261215110000_avatars'),
  ('20261215120000', '20261215120000_names'),
  ('20261215130000', '20261215130000_roles'),
  ('20261215140000', '20261215140000_results'),
  ('20261215150000', '20261215150000_grammar_questions'),
  ('20261215160000', '20261215160000_avatar_limits'),
  ('20261215170000', '20261215170000_validation'),
  ('20261215180000', '20261215180000_words'),
  ('20261215190000', '20261215190000_security'),
  ('20261215200000', '20261215200000_word_definitions'),
  ('20261215210000', '20261215210000_extra_words_and_round_check'),
  ('20261216100000', '20261216100000_leaderboards'),
  ('20261216110000', '20261216110000_account_data'),
  ('20261216120000', '20261216120000_platform_stats'),
  ('20261216130000', '20261216130000_checked_rounds'),
  ('20261216140000', '20261216140000_daily_board'),
  ('20261216150000', '20261216150000_word_collection'),
  ('20261216160000', '20261216160000_duels'),
  ('20261216170000', '20261216170000_duel_results'),
  ('20261216180000', '20261216180000_english_traps'),
  ('20261216190000', '20261216190000_duel_list'),
  ('20261216200000', '20261216200000_weekly_leagues'),
  ('20261216210000', '20261216210000_traps_runs'),
  ('20261216220000', '20261216220000_duels_page'),
  ('20261216230000', '20261216230000_cancel_duel'),
  ('20261217100000', '20261217100000_audit_fixes_1'),
  ('20261217110000', '20261217110000_audit_fixes_2'),
  ('20261217120000', '20261217120000_audit_fixes_3'),
  ('20261217130000', '20261217130000_audit_fixes_4'),
  ('20261217140000', '20261217140000_grammar_runs'),
  ('20261217160000', '20261217160000_my_totals'),
  ('20261217170000', '20261217170000_revoke_trigger_functions'),
  ('20261217180000', '20261217180000_keep_duels_after_deletion'),
  ('20261218100000', '20261218100000_grammar_league_points'),
  ('20261218110000', '20261218110000_keep_duels_on_delete_results'),
  ('20261218120000', '20261218120000_duel_invites'),
  ('20261218130000', '20261218130000_typing_runs')
  on conflict (version) do nothing;

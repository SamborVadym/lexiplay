-- Cases for the migration log, run by `npm run test:sql` (see scripts/test-sql.mjs).
-- Every migration recording itself exactly once is checked against the files by `npm run migrations:check`.

-- case: the log has one row per version, and recording a migration twice changes nothing
select private.record_migration('20261215090000_migration_log');
select private.record_migration('20261215090000_migration_log');
select count(*) filter (where version = '20261215090000') as rows_for_first from private.schema_migrations

-- case: FAIL a signed-in user reads the log
set local role authenticated;
select * from private.schema_migrations

-- case: FAIL a visitor records a migration
set local role anon;
select private.record_migration('20990101000000_fake')

-- case: FAIL a signed-in user writes to the log
set local role authenticated;
insert into private.schema_migrations (version, name) values ('20990101000000', '20990101000000_fake')

-- case: FAIL a version that is not a 14-digit timestamp
insert into private.schema_migrations (version, name) values ('1', 'one')

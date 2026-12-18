-- Migration log: which migrations this database has had. Every migration ends with
--   select private.record_migration('<file name without .sql>');
-- so `supabase/migration_status.sql` can show what is applied and what is still pending.
-- The `private` schema is not exposed through the API (Supabase serves only the schemas listed in its API settings,
-- by default `public`), and nobody but the owner gets a privilege on it.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.schema_migrations (
  version text primary key check (version ~ '^[0-9]{14}$'),
  name text not null,
  applied_at timestamptz not null default now()
);

alter table private.schema_migrations enable row level security;
revoke all on private.schema_migrations from public, anon, authenticated;

comment on table private.schema_migrations is 'One row per applied migration file (version = the timestamp in its name).';

-- Takes the file name without ".sql", for example '20261215090000_migration_log'. Safe to run twice.
create or replace function private.record_migration(migration text)
returns void
language sql
set search_path = ''
as $$
  insert into private.schema_migrations (version, name)
  values (split_part(migration, '_', 1), migration)
  on conflict (version) do nothing;
$$;

revoke all on function private.record_migration(text) from public, anon, authenticated;

select private.record_migration('20261215090000_migration_log');

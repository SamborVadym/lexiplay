/* oxlint-disable no-console -- command-line helper: it reports on the console. */
// Shared by the SQL scripts: an in-memory Postgres (PGlite) with every migration applied on top of small stand-ins
// for Supabase's auth and storage schemas.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const migrationsDir = path.join(root, 'supabase/migrations');
export const testsDir = path.join(root, 'supabase/tests');

// Just enough of Supabase: the API roles, auth.uid() from a setting (as PostgREST sets it from the JWT), storage.
const SUPABASE_STANDINS = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}', is_anonymous boolean not null default false);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (id serial, bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`;

export const sqlFiles = (dir) =>
  fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: fs.readFileSync(path.join(dir, file), 'utf8') }));



/** A fresh database with every migration applied; exits the process when one fails. */
export const createMigratedDb = async () => {
  const db = new PGlite();
  await db.exec(SUPABASE_STANDINS);
  for (const { file, sql } of sqlFiles(migrationsDir)) {
    try {
      await db.exec(sql);
      console.log('migrated', file);
    } catch (error) {
      console.log('MIGRATION FAILED', file, error.message);
      process.exit(1);
    }
  }
  return db;
};

/* oxlint-disable no-console -- a command-line script: it reports on the console. */
// Runs every migration in an in-memory Postgres (PGlite), on top of small stand-ins for Supabase's auth and storage
// schemas, then each case in supabase/tests/*.sql. A case starts with a line `-- case: <title>`; one whose title starts
// with FAIL must raise an error, any other must not. Each case runs in a transaction that is rolled back. A line
// `\i <path>` (as in psql) is replaced by that file, relative to the repo root, for example to load a seed.
// Exit code 1 when anything is unexpected, so CI fails.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = path.join(root, 'supabase/migrations');
const testsDir = path.join(root, 'supabase/tests');

// Just enough of Supabase: the API roles, auth.uid() from a setting (as PostgREST sets it from the JWT), storage.
const SUPABASE_STANDINS = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (id serial, bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`;

const sqlFiles = (dir) =>
  fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: fs.readFileSync(path.join(dir, file), 'utf8') }));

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

let failures = 0;
const cases = sqlFiles(testsDir)
  .map(({ sql }) => sql)
  .join('\n')
  .split(/^-- case: /m)
  .slice(1);

for (const block of cases) {
  const [title, ...raw] = block.split('\n');
  const lines = raw.map((line) => (line.startsWith('\\i ') ? fs.readFileSync(path.join(root, line.slice(3).trim()), 'utf8') : line));
  const mustFail = title.startsWith('FAIL');
  try {
    const results = await db.exec(`begin; ${lines.join('\n')}`);
    const rows = results.at(-1)?.rows ?? [];
    if (mustFail) failures += 1;
    console.log(mustFail ? 'UNEXPECTED SUCCESS' : 'ok', title, rows.length > 0 ? JSON.stringify(rows) : '');
  } catch (error) {
    if (!mustFail) failures += 1;
    console.log(mustFail ? 'ok' : 'UNEXPECTED ERROR', title, '->', error.message);
  }
  await db.exec('rollback');
}

if (failures > 0) {
  console.log(`\n${failures} unexpected result(s)`);
  process.exit(1);
}

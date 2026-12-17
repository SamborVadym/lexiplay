/* oxlint-disable no-console -- a command-line script: it reports on the console. */
// Runs every migration in an in-memory Postgres (PGlite), on top of small stand-ins for Supabase's auth and storage
// schemas, then each case in supabase/tests/*.sql. A case starts with a line `-- case: <title>`; one whose title starts
// with FAIL must raise an error, any other must not. Each case runs in a transaction that is rolled back. A line
// `\i <path>` (as in psql) is replaced by that file, relative to the repo root, for example to load a seed.
// Exit code 1 when anything is unexpected, so CI fails.
import fs from 'node:fs';
import path from 'node:path';
import { createMigratedDb, root, sqlFiles, testsDir } from './lib/migrated-db.mjs';

const db = await createMigratedDb();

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

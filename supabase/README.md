# Supabase

Lexiplay's backend is a Supabase project (Postgres, Auth). The site stays static: the browser talks to Supabase with the
public **publishable key**, and Row Level Security in the database decides what each visitor may read or change.

## Migrations

Every change to the database is a SQL file in `migrations/`, named `<timestamp>_<what>.sql` and applied in name order.
Never edit a migration that has already been applied; add a new one.

To apply one: Supabase dashboard → **SQL Editor** → paste the file → **Run**. (Later this can move to the Supabase CLI,
`supabase db push`, which reads the same folder.)

Every new table must `enable row level security` and have policies in the same migration.

`npm run test:sql` (also in CI) runs every migration in an in-memory Postgres (PGlite) with small stand-ins for
Supabase's `auth` and `storage`, then the cases in `tests/*.sql`. A case is a block that starts with `-- case: <title>`;
a title starting with `FAIL` must raise an error. Add cases for every new rule, especially what a player must not be
able to do.

## Keys

Create `.env.local` in the repo root (git ignores it) with the values from Project Settings → API Keys:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# "true" once the Google provider is enabled (Authentication → Sign In / Providers).
VITE_AUTH_GOOGLE=false
```

- Without these the site works as before, just without sign-in.
- The URL and the publishable key are public by design and end up in the built site.
- The **secret** key (and the legacy `service_role` key) bypasses Row Level Security. It never goes into this repo,
  the app or a chat.

## Seed data (the grammar quiz questions)

`seed/grammar_questions_NN.sql` files hold the quiz's question bank. They are **generated**: edit
`scripts/grammar/batch-NN.mjs` and run `npm run build:grammar`, which checks every row (four different options, a valid
correct index, both explanations, one blank in the prompt, no repeated or near-repeated sentences) and writes the SQL.
Run a seed in the SQL Editor after the `grammar_questions` migration. Running one twice is safe: sentences that are already
there are skipped. A question that is wrong is hidden with `update public.grammar_questions set active = false where id = '…'`.

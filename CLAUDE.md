# CLAUDE.md

Lexiplay: a platform of fun games and learning tools for practicing English. The copy never singles out a language group; the interface is simply Ukrainian by default for now. Client-only React app (hosted on GitHub Pages once the repo is public). The games Word Builder and Typing Speed Test live in their own repos today; the plan is to move them in as modules of this app, sharing one account/profile and one Supabase backend.

This file holds only what you can't learn from the code. Read `package.json` and `.github/workflows/` for commands and checks; put rules that a tool can check into oxlint, TypeScript, Jest or CI, not here.

## How Vadym wants the code

- Stack: Vite, React, TypeScript strict, Tailwind 4, oxlint, npm. Every function is an arrow function, components included (oxlint `func-style`).
- Components only render. State, effects and event handlers go into custom hooks in `src/hooks/`; pure logic goes into `src/utils/`; types into `src/types/`.
- Tests use Jest (with `@swc/jest`), not Vitest. They live in the top-level `test/` folder, mirroring `src/`, never next to the code. Coverage must stay at 95% or more.
- Browser storage: `sessionStorage` only, never `localStorage` (oxlint blocks it).
- Don't add a dependency without saying why. Never commit secrets.

## Product decisions

- The interface is Ukrainian by default, with an English switch. **All text lives in one place, `src/locales/<language>/`** (`en/` is the reference, `uk/` has the same files and exactly the same keys). The shell's texts are split by area (`common`, `home`, `auth`, `profile`, `privacy`) and merged in `app.ts`; each game has one file named after it (`word-builder.ts`, `typing-speed-test.ts`, `grammar-quiz.ts`). A game's file is imported only by that game, so it loads lazily with the game and the main bundle doesn't grow; never import a game's texts from shell code. Games have no `locales` folder of their own. One test (`test/locales/locales.test.ts`) checks keys, placeholders, empty texts and Ukrainian plural forms for every file. Components get `t` from `useI18n()`.
- Dark and light theme, like the sibling games (`data-theme` on `<html>`; the light theme remaps the slate colours in `src/index.css`, so write components with the dark palette).
- Routing: `react-router` v7 (v8 is ESM-only and Jest can't load it). `BrowserRouter` with `basename` from Vite's `BASE_URL` (`src/utils/router.ts`); the build copies `index.html` to `404.html` (`scripts/spa-fallback.mjs`) so a direct link or reload of `/lexiplay/word-builder` works on GitHub Pages. Tests render `App` inside `MemoryRouter`.
- Adding a game = one entry in `src/data/games.ts` (id, route `path`, emoji, accent) plus its `game.<id>.title` and `game.<id>.description` texts in `src/locales/{en,uk}/home.ts`, and the game's own texts in `src/locales/{en,uk}/<id>.ts` (copy the i18n files of an existing game: `types/i18n.ts`, `utils/i18n.ts`, `hooks/useI18n.ts`; add the new catalogs to the list in `test/locales/locales.test.ts`); the card opens the internal route. Games live in `src/games/<id>/` (a game's own decisions go in a `CLAUDE.md` there; see `src/games/word-builder/CLAUDE.md` and `src/games/typing-speed-test/CLAUDE.md`) and are lazy-loaded by the registry entry's `component`; game storage keys are namespaced `<id>:*`; each game page is wrapped in `GameShell` (back link to the home page). Theme and interface language are Lexiplay's, shared by all games.

## App state

- Shared state lives in one Zustand store, `src/store/appStore.ts`: settings (theme, language, English level; persisted to sessionStorage under `lexiplay:settings`), who is signed in, the loaded profile and which dialog is open. Components and games read it with selectors; `useAuthSync` and `useProfileSync` (run once by `useApp`) keep it in step with Supabase. Tests reset it in `test/setup/jest.setup.ts`.
- Role (Vadym): "I want to learn" (student) or "I'm a teacher" (teacher), chosen at sign-up, changeable on the profile; accounts from before roles are asked once. `useRole()` gives it (null in the profile = not chosen = student). Teacher features come later. The `role` column only ever holds student/teacher and people can change it themselves, so anything privileged (admin, verified teacher) must live in its own table or column that only the service role writes.
- Games read Lexiplay-wide values (theme, language, level) from the store, never from their own copy.
- Settings follow the account through `usePreference(key, value, isValid, apply)`: signed in, each one lives under its key in `profiles.preferences` (`theme`, `wordBuilder`, `typingTest`, `typingAppearance`). On sign-in a saved value wins, a missing or invalid one is filled from the tab, and every change is written. The level and language have their own columns (`useProfileSync`). Signed out, settings stay in sessionStorage as before. A new setting needs a strict `isValid`: a saved value is used only when it's exactly what the game would keep.

## Backend (Supabase)

- Supabase gives auth and Postgres; the site stays static. See `supabase/README.md` for keys and how migrations are applied.
- Every database change is a new SQL file in `supabase/migrations/`. New tables must enable Row Level Security, have policies, and grant privileges explicitly (the project does not grant API access to new tables automatically); nothing for `anon` unless needed.
- Only the publishable key goes into the app (the `VITE_SUPABASE_*` env vars). The secret / service_role key never goes into the repo, the app or a chat.
- The app must keep working without Supabase (no env vars) and for signed-out visitors, exactly as before. Signing in adds syncing on top.
- Only `src/lib/supabase.ts` creates the client (it reads `import.meta.env` and is the one file left out of coverage). Components get it from `useSupabase()` (set by `App`), libs take it as an argument; tests use `test/mocks/fakeSupabase.ts`.
- The sign-in session is kept in sessionStorage like everything else, so it ends when the tab closes.
- Signing out (from any page, or the session ending) goes to the home page (`useHomeOnSignOut`); `/profile` sends signed-out visitors home.

## Results and statistics

- Every finished round or test is one row in the database that can't be changed (`word_builder_rounds`, `typing_tests`); stats, streaks, best scores and leaderboards are computed from these rows, never stored as totals the client can write. The plan (Vadym approved it): https://claude.ai/artifact/4nYfn7SaTGCVQBZnDT4fyA
- Games store a result only through `useRecordResult()` (`src/lib/resultQueue.ts`): signed in it goes to the account; signed out, or when the write fails, it waits in sessionStorage (`lexiplay:unsent-results`) and is sent when someone signs in or the connection comes back. Each result has a `clientId` so it never counts twice.
- Rows sent later are marked `deferred`: they count in the player's own stats but never on leaderboards. The database checks values, word letters and the pace of live rounds (`supabase/tests/results.sql`).
- Leaderboards come only from the database's `leaderboard(game, period, a, b, limit)` function (security definer, callable signed out). It ranks the best live result per player (never `deferred`) and returns only public fields (name, photo, score, place; never an id or email). It leaves out people who hide themselves, except to themselves, and gives the viewer's own place, the next score up and the places gained in 7 days. The `/stats` page (`useLeaderboard`, `LeaderboardCard`) shows one board per game: Today, This week (last 7 days) and All time tabs, plus filters (Word Builder by round length and shortest word, Typing Test by seconds). Each board has a button that opens the game. Add a board by adding its game to the SQL and to `BOARD_GAMES`.
- The daily challenge has its own board, `daily_board(day, limit)`: each player's counted attempt of one Kyiv day (`mode = 'daily'`), most words first, a tie going to the longer best word, then to who finished first. It never includes the big word. `DailyBoardCard` shows it on `/stats` (top 10) and the home page (top 3); a board that can't be read is left out. After a counted attempt Word Builder shows the player's place, and the shared result says "Daily #N" and the place.
- Weekly leagues (`20261216200000_weekly_leagues.sql`, `my_league()`): a week runs Monday to Sunday in Kyiv. Points are worked out from that week's live results whenever they are read (`league_points`: words found, typing tests at speed × accuracy ÷ 3, at most 300 a day), never stored. A player shown on leaderboards joins a group of up to 30 at their tier (Bronze, Silver, Gold, Diamond) the first time they open their league with points; hidden players see only their points. When the week is over (`settle_leagues`, pg_cron hourly on Mondays, and on the next `my_league`) the top 5 move up and the bottom 5 down (`league_history`). `LeagueCard` (home, `/stats`) shows the group, the zones and the points to the promotion zone; the profile shows the tier history. New games add their points in `league_points`.
- English Traps is checked on the server in runs (`traps_runs`): the Traps board ranks the longest streak without mistakes. See `src/games/english-traps/CLAUDE.md`.
- English Grammar Quiz is checked on the server in runs too (`grammar_runs`), with the same streak and board. See `src/games/grammar-quiz/CLAUDE.md`.
- Platform totals (players, rounds, tests, words found, active in 24 hours) come from `platform_summary()`. It reads one summary row that pg_cron refreshes every 10 minutes (`refresh_platform_stats`), so visits never count every row. The home page (`HomeStats`) and `/stats` show the totals (`PlatformNumbers`).
- Personal stats are computed in the browser from the account's rounds and tests in the store (`useMyStats`, `src/utils/activity.ts`): the streak, the daily goal (`DAILY_GOAL` results a day, on the home page), and records, the speed trend and the 12-week activity grid (the profile's `StatsSection`). Days are the player's local calendar days.
- The profile's "Your data" section (`DataSection`, `useAccountData`) keeps what `/privacy` promises. It has the leaderboards switch and the "show my first name" switch (`preferences.publicFirstName`), "Download my data" (one JSON file of the person's own rows), and deleting results or the whole account. Deleting asks a second time and goes through the `delete_my_results` / `delete_my_account` database functions; photo files are removed through the storage API first. Results can never be deleted one by one. When a table with personal data is added, add it to `exportData`.
- What is kept and shown is described to players on `/privacy` (and at sign-up); change that page when the data changes.

## Validation

- Every rule on what people type lives once in `src/utils` (`identity.ts`, `credentials.ts`), returns a locale key, and is enforced again in the database (check constraints, triggers) with the same rule, tested in `supabase/tests/`. Never trust the browser alone.
- Forms use `noValidate` and show our own message (`role="alert"` with an id); the field it is about gets `aria-invalid` and `aria-describedby` pointing to it. Raw Supabase error text is never shown: known codes map to friendly keys (`src/lib/auth.ts`, `useIdentity`).
- New passwords: 8–72 characters with a letter and a digit (`newPasswordError`), with a strength hint; signing in doesn't check the rule, so older accounts still work. Supabase's own minimum (Authentication settings) must match.

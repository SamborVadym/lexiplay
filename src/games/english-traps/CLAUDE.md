# English Traps module

Ten quick questions on mistakes Ukrainian speakers really make in English: false friends ("magazine" is not «магазин»), word-for-word translations ("make a photo"), prepositions ("depend from"), mixed-up pairs (say / tell) and typical grammar slips. A module of Lexiplay (`src/games/english-traps`, route `/english-traps`). The repo-wide conventions are in the root `CLAUDE.md`. Plan: https://claude.ai/artifact/8DVBRxHzYRSHzHieac38mg

## Product decisions

- The bank lives in the database (`traps`, `supabase/migrations/20261216180000_english_traps.sql`), built like `grammar_questions`: public to read, no writes from the browser. `random_traps(count)` serves a round. With no client, an error or too few rows the game uses the small bundled set in `data/fallbackTraps.ts`.
- The traps are written in `scripts/english-traps/traps.py` (right answer first; the game shuffles the options). `python3 scripts/english-traps/build.py` writes the seed `supabase/seed/english_traps.sql` (safe to run again: a prompt that is already there is skipped) and the bundled set, so both say the same. Don't edit those two files by hand. Vadym reviews new traps before the seed is run.
- After each answer: a one-line explanation in Ukrainian (whatever the interface language, since the traps are about Ukrainian) and an English example.
- Prompts, options and examples are English and marked `lang="en"`; explanations `lang="uk"`.
- Results, stats and a Traps board come in the next step (`traps_rounds`).

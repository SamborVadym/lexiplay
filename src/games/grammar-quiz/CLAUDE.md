# English Grammar Quiz module

Ten multiple-choice grammar questions for the person's English level, with the rule shown after each answer. A module of Lexiplay (`src/games/grammar-quiz`, route `/grammar-quiz`). The engine (seeded PRNG, shuffled options, retry the same or new questions) comes from Vadym's `react-quiz` project. The repo-wide conventions are in the root `CLAUDE.md`.

## Product decisions

- The question bank lives in the Supabase database (`grammar_questions`), not in the code. `lib/questions.ts` asks the `random_grammar_questions` function; with no client, no function yet, an error or too few rows it uses the small bundled set in `data/fallbackQuestions.ts`. Don't grow the bundled set into the real bank.
- Level comes from the profile (`settings.level`, sessionStorage; also stored in the profile when signed in), mapped to A1–C1 in `utils/levels.ts`. Questions come from the level and the one below it.
- Questions, answer options and the game title are always English. The explanation of the rule is Ukrainian up to B1 and English above, whatever the interface language is (Vadym's rule).
- One answer per question; it can't be changed once the rule is shown.
- Strings: `src/locales/en/grammar-quiz.ts` is the reference, `src/locales/uk/grammar-quiz.ts` has the same keys. A test fails on hard-coded visible text in `components/`.

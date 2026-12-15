# CLAUDE.md

Lexiplay: a platform of fun games and learning tools for practicing English, aimed at Ukrainian speakers for now. Client-only React app (hosted on GitHub Pages once the repo is public). The games Word Builder and Typing Speed Test live in their own repos today; the plan is to move them in as modules of this app, sharing one account/profile and one Supabase backend (not set up yet).

This file holds only what you can't learn from the code. Read `package.json` and `.github/workflows/` for commands and checks; put rules that a tool can check into oxlint, TypeScript, Jest or CI, not here.

## How Vadym wants the code

- Stack: Vite, React, TypeScript strict, Tailwind 4, oxlint, npm. Every function is an arrow function, components included (oxlint `func-style`).
- Components only render. State, effects and event handlers go into custom hooks in `src/hooks/`; pure logic goes into `src/utils/`; types into `src/types/`.
- Tests use Jest (with `@swc/jest`), not Vitest. They live in the top-level `test/` folder, mirroring `src/`, never next to the code. Coverage must stay at 95% or more.
- Browser storage: `sessionStorage` only, never `localStorage` (oxlint blocks it).
- Don't add a dependency without saying why. Never commit secrets.

## Product decisions

- The interface is Ukrainian by default, with an English switch. All text is in `src/locales/` (`en.ts` is the reference, `uk.ts` must have exactly the same keys; a test checks it). Components get `t` from `useI18n()`.
- Dark and light theme, like the sibling games (`data-theme` on `<html>`; the light theme remaps the slate colours in `src/index.css`, so write components with the dark palette).
- Adding a game to the home page = one entry in `src/data/games.ts` plus its `game.<id>.title` and `game.<id>.description` texts in both locale files. Until a game becomes a module of this app, its entry links to its live site.
- Deploy: `.github/workflows/deploy.yml` publishes `dist` to GitHub Pages (https://samborvadym.github.io/lexiplay/) on every push to `main`. Pages source must be "GitHub Actions". `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are read from repository Actions variables when they exist (publishable key only, never a secret key).

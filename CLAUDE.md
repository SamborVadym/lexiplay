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
- Routing: `react-router` v7 (v8 is ESM-only and Jest can't load it). `BrowserRouter` with `basename` from Vite's `BASE_URL` (`src/utils/router.ts`); the build copies `index.html` to `404.html` (`scripts/spa-fallback.mjs`) so a direct link or reload of `/lexiplay/word-builder` works on GitHub Pages. Tests render `App` inside `MemoryRouter`.
- Adding a game = one entry in `src/data/games.ts` (id, route `path`, emoji, accent) plus its `game.<id>.title` and `game.<id>.description` texts in both locale files; the card opens the internal route. Games live in `src/games/<id>/` (a game's own decisions go in a `CLAUDE.md` there; see `src/games/word-builder/CLAUDE.md` and `src/games/typing-speed-test/CLAUDE.md`) and are lazy-loaded by the registry entry's `component`; game storage keys are namespaced `<id>:*`; each game page is wrapped in `GameShell` (back link to the home page). Theme and interface language are Lexiplay's, shared by all games.

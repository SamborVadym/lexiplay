/** Architecture rules for Sokeeable. Run with `npm run deps`. */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular imports make code hard to load and test.',
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ['type-only'] } },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'A file nothing imports is probably dead code.',
      from: { orphan: true, pathNot: ['\\.d\\.ts$', '^src/main\\.tsx$'] },
      to: {},
    },
    {
      name: 'utils-stay-pure',
      severity: 'error',
      comment: 'Pure logic (utils, types, data) must not import React, hooks, components or stores.',
      // The game registry lazy-loads components (React.lazy) and the Game type names React's component types.
      from: { path: ['^src/(utils|types|data|locales)/', '^src/games/[^/]+/(utils|types)/'], pathNot: ['^src/data/games\\.ts$', '^src/types/game\\.ts$'] },
      to: { path: ['^src/(hooks|components|store)/', '^src/games/[^/]+/(hooks|components)/', '^node_modules/(react|react-dom|zustand|react-router)/'] },
    },
    {
      name: 'lib-has-no-ui',
      severity: 'error',
      comment: 'src/lib talks to Supabase and the browser; it must not import hooks, components or the store.',
      from: { path: '^src/lib/' },
      to: { path: ['^src/(hooks|components|store)/', '^src/games/[^/]+/(hooks|components)/'] },
    },
    {
      name: 'hooks-do-not-import-components',
      severity: 'error',
      comment: 'Components use hooks, not the other way around.',
      from: { path: ['^src/hooks/', '^src/games/[^/]+/hooks/'] },
      to: { path: ['^src/components/', '^src/games/[^/]+/components/'] },
    },
    {
      name: 'components-do-not-use-supabase-directly',
      severity: 'error',
      comment: 'Components only render: data access belongs in hooks and lib (the client comes from useSupabase()).',
      from: { path: ['^src/components/', '^src/games/[^/]+/components/'] },
      to: { path: '^node_modules/@supabase/', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'shell-does-not-import-game-internals',
      severity: 'error',
      comment: 'Games load lazily; shell code must not import a game (only src/data/games.ts registers them, through lazy imports).',
      from: { path: '^src/', pathNot: ['^src/games/', '^src/data/games\\.ts$', '^src/main\\.tsx$'] },
      to: { path: '^src/games/', dependencyTypesNot: ['dynamic-import'] },
    },
    {
      name: 'games-are-independent',
      severity: 'error',
      comment: 'A game must not import another game.',
      from: { path: '^src/games/([^/]+)/' },
      to: { path: '^src/games/([^/]+)/', pathNot: '^src/games/$1/' },
    },
    {
      name: 'no-test-imports-in-src',
      severity: 'error',
      comment: 'Production code must not import test files.',
      from: { path: '^src/' },
      to: { path: '^test/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.app.json' },
    tsPreCompilationDeps: true,
    exclude: { path: '\\.css$' },
  },
};

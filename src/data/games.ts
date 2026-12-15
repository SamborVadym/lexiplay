import { lazy } from 'react';
import type { Game } from '../types/game';

/** The games on the home page, in order. To add one: an entry here (its route) plus its two texts in both locale files. */
export const GAMES = [
  { id: 'word-builder', path: '/word-builder', component: lazy(() => import('../games/word-builder')), emoji: '🧩', accent: 'amber' },
  {
    id: 'typing-speed-test',
    path: '/typing-speed-test',
    legacyUrl: 'https://samborvadym.github.io/typing-speed-test/',
    emoji: '⌨️',
    accent: 'emerald',
  },
] as const satisfies readonly Game[];

export type GameId = (typeof GAMES)[number]['id'];

/** A registry entry with its literal id, so `game.${id}.title` is a checked locale key. */
export type GameEntry = (typeof GAMES)[number];

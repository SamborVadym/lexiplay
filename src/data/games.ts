import { lazy } from 'react';
import type { Game } from '../types/game';

const wordBuilder = () => import('../games/word-builder');
const typingSpeedTest = () => import('../games/typing-speed-test');
const grammarQuiz = () => import('../games/grammar-quiz');
const englishTraps = () => import('../games/english-traps');

/** The games on the home page, in order. To add one: an entry here (its route) plus its two texts in both locale files. */
export const GAMES = [
  { id: 'word-builder', path: '/word-builder', load: wordBuilder, component: lazy(wordBuilder), emoji: '🧩', accent: 'amber' },
  { id: 'typing-speed-test', path: '/typing-speed-test', load: typingSpeedTest, component: lazy(typingSpeedTest), emoji: '⌨️', accent: 'emerald' },
  { id: 'grammar-quiz', path: '/grammar-quiz', load: grammarQuiz, component: lazy(grammarQuiz), emoji: '📝', accent: 'violet' },
  { id: 'english-traps', path: '/english-traps', load: englishTraps, component: lazy(englishTraps), emoji: '🪤', accent: 'rose' },
] as const satisfies readonly Game[];

export type GameId = (typeof GAMES)[number]['id'];

/** A registry entry with its literal id, so `game.${id}.title` is a checked locale key. */
export type GameEntry = (typeof GAMES)[number];

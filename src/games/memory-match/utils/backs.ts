import type { CardBackId, MemoryProgress } from '../types/memory';

/** A card back: how it looks (Tailwind classes for the back of a card, and its symbol) and what unlocks it. */
export type CardBack = { id: CardBackId; className: string; symbol: string; unlocked: (progress: MemoryProgress) => boolean };

/** Under 30 seconds (at a person's pace) unlocks Lightning. */
export const FAST_MS = 30_000;

/** In the order they are shown: the classic back first, then the achievements from the easiest. */
export const CARD_BACKS: readonly CardBack[] = [
  { id: 'classic', className: 'bg-fuchsia-500/20 text-fuchsia-300 ring-fuchsia-400/40', symbol: '?', unlocked: () => true },
  { id: 'stars', className: 'bg-indigo-500/25 text-amber-300 ring-indigo-400/50', symbol: '★', unlocked: (p) => p.boards >= 1 },
  { id: 'emerald', className: 'bg-emerald-500/20 text-emerald-400 ring-emerald-400/50', symbol: '◆', unlocked: (p) => p.clean >= 1 },
  { id: 'lightning', className: 'bg-amber-500/20 text-amber-300 ring-amber-400/50', symbol: '⚡', unlocked: (p) => p.fastestMs !== null && p.fastestMs < FAST_MS },
  { id: 'waves', className: 'bg-sky-500/20 text-sky-300 ring-sky-400/50', symbol: '≈', unlocked: (p) => p.boards >= 10 },
  { id: 'crown', className: 'bg-rose-500/20 text-rose-300 ring-rose-400/50', symbol: '♛', unlocked: (p) => p.duelWins >= 1 },
  { id: 'galaxy', className: 'bg-linear-to-br from-violet-600/40 to-fuchsia-500/30 text-violet-300 ring-violet-400/50', symbol: '✦', unlocked: (p) => p.boards >= 50 },
];

const IDS: readonly string[] = CARD_BACKS.map(({ id }) => id);

export const isCardBackId = (value: unknown): value is CardBackId => typeof value === 'string' && IDS.includes(value);

/** The backs a player has: the classic one always, the rest from their progress (none of those signed out). */
export const unlockedBacks = (progress: MemoryProgress | null): CardBackId[] =>
  CARD_BACKS.filter((back) => back.id === 'classic' || (progress !== null && back.unlocked(progress))).map(({ id }) => id);

/** The back to show: the picked one while it is unlocked, else the classic one (results deleted, signed out). */
export const backToShow = (picked: CardBackId, unlocked: readonly CardBackId[]): CardBack =>
  CARD_BACKS.find(({ id }) => id === picked && unlocked.includes(id)) ?? (CARD_BACKS[0] as CardBack);

/** Backs in `now` that weren't in `before`: what a board just unlocked. */
export const newBacks = (before: readonly CardBackId[], now: readonly CardBackId[]): CardBackId[] => now.filter((id) => !before.includes(id));

/** sessionStorage key of the picked back (the account keeps it under `memoryBack`). */
export const BACK_KEY = 'memory-match:back';

/** The back picked in this tab (sessionStorage only); the classic one when there is none or it can't be read. */
export const loadBack = (storage: Storage = sessionStorage): CardBackId => {
  try {
    const saved = storage.getItem(BACK_KEY);
    return isCardBackId(saved) ? saved : 'classic';
  } catch {
    return 'classic';
  }
};

export const saveBack = (id: CardBackId, storage: Storage = sessionStorage): void => {
  try {
    storage.setItem(BACK_KEY, id);
  } catch {
    // Storage full or blocked: the pick just won't survive a reload.
  }
};

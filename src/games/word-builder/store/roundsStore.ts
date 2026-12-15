import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Round } from '../types/round';

/** How many rounds the browser keeps; the oldest go first. */
export const ROUNDS_KEPT = 50;

type RoundsState = {
  /** Loaded rounds by big word, oldest first. */
  rounds: Record<string, Round>;
  order: string[];
  keep: (round: Round) => void;
};

/**
 * Every round loaded from the database (Vadym: keep them in Zustand), so when the same big word comes up again its
 * answers come from here. Copied to sessionStorage (`word-builder:rounds`), so a reload doesn't fetch them again.
 */
export const useRoundsStore = create<RoundsState>()(
  persist(
    (set) => ({
      rounds: {},
      order: [],
      keep: (round) =>
        set(({ rounds, order }) => {
          const nextOrder = [...order.filter((word) => word !== round.bigWord), round.bigWord];
          const dropped = nextOrder.slice(0, Math.max(0, nextOrder.length - ROUNDS_KEPT));
          const kept = { ...rounds, [round.bigWord]: round };
          for (const word of dropped) delete kept[word];
          return { rounds: kept, order: nextOrder.slice(-ROUNDS_KEPT) };
        }),
    }),
    {
      name: 'word-builder:rounds',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ rounds, order }) => ({ rounds, order }),
    },
  ),
);

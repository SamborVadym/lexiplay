import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreference } from '../../../hooks/usePreference';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { fetchProgress } from '../lib/memory';
import type { CardBackId, MemoryProgress } from '../types/memory';
import { backToShow, isCardBackId, loadBack, newBacks, saveBack, unlockedBacks } from '../utils/backs';

/**
 * Card backs: the achievement counts from the server (read on sign-in and again after each finished board, `after`),
 * the backs they unlock, the one the player picked (kept in the tab and in the account's preferences), and the backs the
 * last board just unlocked.
 */
export const useCardBacks = (after: unknown = null) => {
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  const [progress, setProgress] = useState<MemoryProgress | null>(null);
  const [picked, setPicked] = useState<CardBackId>(() => loadBack());
  const [fresh, setFresh] = useState<CardBackId[]>([]);
  /** The backs before the last read, to tell what a board just unlocked (null until the first read). */
  const before = useRef<CardBackId[] | null>(null);

  const pick = useCallback((id: CardBackId) => {
    setPicked(id);
    saveBack(id);
  }, []);
  usePreference('memoryBack', picked, isCardBackId, pick);

  useEffect(() => {
    if (!client || !signedIn) return undefined;
    let current = true;
    void fetchProgress(client).then((next) => {
      if (!current || next === null) return;
      const now = unlockedBacks(next);
      setFresh(before.current === null ? [] : newBacks(before.current, now));
      before.current = now;
      setProgress(next);
    });
    return () => {
      current = false;
    };
    // `after` is only a trigger: a board was finished, so the counts may have changed.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [client, signedIn, after]);

  const unlocked = unlockedBacks(signedIn ? progress : null);
  return {
    signedIn,
    progress: signedIn ? progress : null,
    unlocked,
    picked: backToShow(picked, unlocked).id,
    back: backToShow(picked, unlocked),
    /** Backs the last finished board unlocked. */
    fresh: signedIn ? fresh : [],
    pick,
  };
};

export type CardBacksApi = ReturnType<typeof useCardBacks>;

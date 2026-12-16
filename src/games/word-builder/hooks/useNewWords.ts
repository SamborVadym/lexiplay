import { useEffect, useState } from 'react';
import { newWordCount } from '../utils/collection';
import { useCollection } from './useCollection';

/**
 * How many of a finished round's words are new to the player's collection (null signed out, or while playing). Counted
 * once, when the round counts; its words are then counted as collected for the next round.
 */
export const useNewWords = (counted: boolean, words: readonly string[]): number | null => {
  const { available, collection, known, note } = useCollection();
  const [count, setCount] = useState<number | null>(null);
  const ready = available && collection !== null;

  useEffect(() => {
    if (!counted || !ready) {
      // oxlint-disable-next-line react/set-state-in-effect -- a new round starts: forget the last count
      setCount(null);
      return;
    }
    if (count !== null) return;
    // oxlint-disable-next-line react/set-state-in-effect -- counted once, when the round counts
    setCount(newWordCount(words, known));
    note(words);
  }, [counted, ready, count, words, known, note]);

  return count;
};

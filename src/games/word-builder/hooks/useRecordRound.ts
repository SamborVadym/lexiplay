import { useEffect, useState } from 'react';
import { useRecordResult } from '../../../hooks/useResults';
import type { WordBuilderRound } from '../../../types/results';
import { newClientId } from '../../../utils/pendingResults';

type Args = {
  /** The round finished and counts (leaving at once with no words doesn't). */
  counted: boolean;
  bigWord: string;
  words: readonly string[];
  possible: readonly string[];
  durationMinutes: number;
  minWordLength: number;
  dailyDate: string | null;
};

/** Stores each counted round once (in the account when signed in, else until sign-in) and returns it. */
export const useRecordRound = ({ counted, bigWord, words, possible, durationMinutes, minWordLength, dailyDate }: Args) => {
  const record = useRecordResult();
  const [round, setRound] = useState<WordBuilderRound | null>(null);

  useEffect(() => {
    if (!counted) {
      // oxlint-disable-next-line react/set-state-in-effect -- a new round starts: forget the stored one
      setRound(null);
      return;
    }
    if (round !== null) return;
    const found = new Set(words);
    const next: WordBuilderRound = {
      clientId: newClientId(),
      playedAt: new Date().toISOString(),
      durationMinutes,
      minWordLength,
      bigWord,
      dailyDate,
      foundWords: [...words],
      missedCount: possible.filter((word) => !found.has(word)).length,
    };
    // oxlint-disable-next-line react/set-state-in-effect -- the round is stored once, when it is counted
    setRound(next);
    void record({ kind: 'word-builder', result: next });
  }, [counted, round, bigWord, words, possible, durationMinutes, minWordLength, dailyDate, record]);

  return round;
};

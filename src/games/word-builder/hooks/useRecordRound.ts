import { useEffect, useState } from 'react';
import { useRecordResult } from '../../../hooks/useResults';
import { useAppStore } from '../../../store/appStore';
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
  /** A round the database already wrote (a checked round): only shown, never sent. */
  stored?: WordBuilderRound | null;
};

/** Stores each counted round once (in the account when signed in, else until sign-in) and returns it. */
export const useRecordRound = ({ counted, bigWord, words, possible, durationMinutes, minWordLength, dailyDate, stored = null }: Args) => {
  const record = useRecordResult();
  const addRound = useAppStore((state) => state.addRound);
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  const [round, setRound] = useState<WordBuilderRound | null>(null);

  // The database wrote it: it goes straight into the account's rounds, so stats and streaks show it.
  useEffect(() => {
    if (stored && signedIn) addRound(stored);
  }, [stored, signedIn, addRound]);

  useEffect(() => {
    if (!counted || stored) {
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
  }, [counted, stored, round, bigWord, words, possible, durationMinutes, minWordLength, dailyDate, record]);

  return stored ?? round;
};

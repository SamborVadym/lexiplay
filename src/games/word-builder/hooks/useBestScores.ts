import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../../store/appStore';
import type { WordBuilderRound } from '../../../types/results';
import type { ScoreUpdate } from '../types/scores';
import type { Settings } from '../types/settings';
import { scoreUpdateFromRounds } from '../utils/accountStats';
import { recordScore, scopeKey } from '../utils/scores';

type Args = Pick<Settings, 'durationMinutes' | 'minWordLength'> & {
  finished: boolean;
  bigWord: string;
  score: number;
  /** The round as stored (null until it is, or when it doesn't count). */
  round?: WordBuilderRound | null;
};

/**
 * When a round finishes, saves its score once and returns the best scores (per word and overall) for these rules:
 * from the account's rounds when signed in, else from this tab.
 */
export const useBestScores = ({ finished, bigWord, score, durationMinutes, minWordLength, round = null }: Args): ScoreUpdate | null => {
  const [update, setUpdate] = useState<ScoreUpdate | null>(null);
  const saved = useRef(false);
  const rounds = useAppStore((state) => state.rounds);
  const fromAccount = useMemo(() => (rounds && round ? scoreUpdateFromRounds(rounds, round) : null), [rounds, round]);

  useEffect(() => {
    if (!finished) {
      saved.current = false;
      // oxlint-disable-next-line react/set-state-in-effect -- mirrors localStorage, which only an effect may write
      setUpdate(null);
      return;
    }
    if (saved.current) return;
    saved.current = true;
    // oxlint-disable-next-line react/set-state-in-effect -- mirrors localStorage, which only an effect may write
    setUpdate(recordScore(scopeKey(durationMinutes, minWordLength), bigWord, score));
  }, [finished, bigWord, score, durationMinutes, minWordLength]);

  return fromAccount ?? update;
};

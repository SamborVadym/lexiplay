import { useEffect, useRef, useState } from 'react';
import type { ScoreUpdate } from '../types/scores';
import type { Settings } from '../types/settings';
import { recordScore, scopeKey } from '../utils/scores';

type Args = Pick<Settings, 'durationMinutes' | 'minWordLength'> & { finished: boolean; bigWord: string; score: number };

/** When a round finishes, saves its score once and returns the best scores (per word and overall) for these rules. */
export const useBestScores = ({ finished, bigWord, score, durationMinutes, minWordLength }: Args): ScoreUpdate | null => {
  const [update, setUpdate] = useState<ScoreUpdate | null>(null);
  const saved = useRef(false);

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

  return update;
};

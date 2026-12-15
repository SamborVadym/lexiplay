import { useEffect, useRef, useState } from 'react';
import type { Stats } from '../types/stats';
import { readStats, recordGame } from '../utils/stats';

type Args = { finished: boolean; score: number };

/** Progress stats for this tab; a finished round is added once. */
export const useStats = ({ finished, score }: Args): Stats => {
  const [stats, setStats] = useState<Stats>(() => readStats());
  const saved = useRef(false);

  useEffect(() => {
    if (!finished) {
      saved.current = false;
      return;
    }
    if (saved.current) return;
    saved.current = true;
    // oxlint-disable-next-line react/set-state-in-effect -- mirrors localStorage, which only an effect may write
    setStats(recordGame(score));
  }, [finished, score]);

  return stats;
};

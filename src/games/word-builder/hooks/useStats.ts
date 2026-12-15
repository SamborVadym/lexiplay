import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../../store/appStore';
import type { Stats } from '../types/stats';
import { statsFromRounds } from '../utils/accountStats';
import { readStats, recordGame } from '../utils/stats';

type Args = { finished: boolean; score: number };

/** Progress stats: from the account's rounds when signed in, else for this tab (a finished round is added once). */
export const useStats = ({ finished, score }: Args): Stats => {
  const [stats, setStats] = useState<Stats>(() => readStats());
  const saved = useRef(false);
  const rounds = useAppStore((state) => state.rounds);
  const fromAccount = useMemo(() => (rounds ? statsFromRounds(rounds) : null), [rounds]);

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

  return fromAccount ?? stats;
};

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../../../store/appStore';
import type { DailyStatus, DailyStreak } from '../types/daily';
import { streakFromRounds } from '../utils/accountStats';
import { dailyStatus, readStreak, recordDaily } from '../utils/daily';
import { useToday } from './useToday';

type Args = {
  finished: boolean;
  /** The day of the daily word being played (null for a random round), fixed when the round started. */
  dailyDate: string | null;
  now?: () => Date;
};

/** The daily-word streak (from the account's rounds when signed in); a finished daily round counts once, for the day it was started. */
export const useDailyStreak = ({ finished, dailyDate, now = () => new Date() }: Args): DailyStatus => {
  const [streak, setStreak] = useState<DailyStreak>(() => readStreak());
  const saved = useRef(false);
  const today = useToday(now);
  const rounds = useAppStore((state) => state.rounds);
  const fromAccount = useMemo(() => (rounds ? streakFromRounds(rounds) : null), [rounds]);

  useEffect(() => {
    if (!finished) {
      saved.current = false;
      return;
    }
    if (dailyDate === null || saved.current) return;
    saved.current = true;
    // oxlint-disable-next-line react/set-state-in-effect -- mirrors localStorage, which only an effect may write
    setStreak(recordDaily(dailyDate));
  }, [finished, dailyDate]);

  return dailyStatus(fromAccount ?? streak, today);
};

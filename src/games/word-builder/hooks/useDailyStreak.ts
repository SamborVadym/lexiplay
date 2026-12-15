import { useEffect, useRef, useState } from 'react';
import type { DailyStatus, DailyStreak } from '../types/daily';
import { dailyStatus, readStreak, recordDaily } from '../utils/daily';
import { useToday } from './useToday';

type Args = {
  finished: boolean;
  /** The day of the daily word being played (null for a random round), fixed when the round started. */
  dailyDate: string | null;
  now?: () => Date;
};

/** The daily-word streak; a finished daily round counts once, for the day it was started. */
export const useDailyStreak = ({ finished, dailyDate, now = () => new Date() }: Args): DailyStatus => {
  const [streak, setStreak] = useState<DailyStreak>(() => readStreak());
  const saved = useRef(false);
  const today = useToday(now);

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

  return dailyStatus(streak, today);
};

import { useEffect, useRef, useState } from 'react';
import { dateKey, msUntilNextDay } from '../utils/daily';

/** Today's local date (YYYY-MM-DD). It changes at midnight and when the tab comes back, so a page left open stays right. */
export const useToday = (now: () => Date = () => new Date()): string => {
  const [today, setToday] = useState(() => dateKey(now()));
  const nowRef = useRef(now);

  useEffect(() => {
    nowRef.current = now;
  });

  useEffect(() => {
    const refresh = () => setToday(dateKey(nowRef.current()));
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        refresh();
        schedule();
      }, msUntilNextDay(nowRef.current()));
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return today;
};

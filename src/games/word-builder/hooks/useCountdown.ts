import { useEffect, useRef, useState } from 'react';
import { secondsLeft } from '../utils/time';

const TICK_MS = 250;

/**
 * Counts down from `durationSeconds` while `active`; shows the full duration whenever it is inactive. While `paused`
 * the clock stands still, and it carries on from the same time when unpaused.
 */
export const useCountdown = (durationSeconds: number, active: boolean, onComplete: () => void, paused = false): number => {
  const [left, setLeft] = useState<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  // Time left in milliseconds, kept across pauses (a new deadline is set from it when the clock runs again).
  const leftMs = useRef(durationSeconds * 1000);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  useEffect(() => {
    if (!active) return;
    leftMs.current = durationSeconds * 1000;
    return () => setLeft(null);
  }, [active, durationSeconds]);

  useEffect(() => {
    if (!active || paused) return;
    const deadline = Date.now() + leftMs.current;
    const id = setInterval(() => {
      const now = Date.now();
      leftMs.current = Math.max(0, deadline - now);
      const next = secondsLeft(deadline, now);
      setLeft(next);
      if (next === 0) onCompleteRef.current();
    }, TICK_MS);
    return () => {
      clearInterval(id);
      leftMs.current = Math.max(0, deadline - Date.now());
    };
  }, [active, paused]);

  return active && left !== null ? left : durationSeconds;
};

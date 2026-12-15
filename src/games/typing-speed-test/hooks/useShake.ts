import { useEffect, useRef } from 'react';
import { prefersReducedMotion, SHAKE_DURATION_MS, SHAKE_KEYFRAMES } from '../utils/motion';

/** Shakes the element each time the count goes up (a new mistake), unless it is turned off. */
export const useShake = (count: number, enabled = true) => {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(count);

  useEffect(() => {
    const element = ref.current;
    const isNewMistake = count > previous.current;
    previous.current = count;

    if (enabled && isNewMistake && element && !prefersReducedMotion(window)) {
      element.animate?.(SHAKE_KEYFRAMES, { duration: SHAKE_DURATION_MS, easing: 'ease-in-out' });
    }
  }, [count, enabled]);

  return ref;
};

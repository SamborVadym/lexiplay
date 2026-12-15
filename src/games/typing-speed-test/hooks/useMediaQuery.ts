import { useCallback, useSyncExternalStore } from 'react';

export const TOUCH_QUERY = '(pointer: coarse)';
/** Below Tailwind's sm breakpoint. */
export const NARROW_QUERY = '(max-width: 639px)';

/** Whether a CSS media query matches now, kept up to date. False where matchMedia is missing. */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') {
        return () => undefined;
      }

      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    [query],
  );

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};

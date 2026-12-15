import { useCallback, useEffect, useRef } from 'react';

/**
 * On a phone the on-screen keyboard covers the lower half of the page. When the input is focused,
 * or the visible area changes because the keyboard opens, the typing area is scrolled to the top
 * so the text and the caret stay in view.
 */
export const useKeyboardFocus = (isTouch: boolean) => {
  const areaRef = useRef<HTMLElement>(null);

  const scrollToArea = useCallback(() => {
    areaRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;

    if (!isTouch || !viewport) {
      return undefined;
    }

    viewport.addEventListener('resize', scrollToArea);
    return () => viewport.removeEventListener('resize', scrollToArea);
  }, [isTouch, scrollToArea]);

  const onFocus = useCallback(() => {
    if (isTouch) {
      scrollToArea();
    }
  }, [isTouch, scrollToArea]);

  return { areaRef, onFocus };
};

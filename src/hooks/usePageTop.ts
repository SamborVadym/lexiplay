import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/**
 * Opens each new page at the top: when a link or the app moves to another page, the window scrolls to the top and,
 * unless the new page already focused something of its own (a game's input), focus moves to `main`, so keyboard and
 * screen reader users start on the new page instead of on the link they left behind.
 * Back and forward are left to the browser, which puts the page back where it was, and so is a link to an anchor
 * (`#games`) or a change of the query string alone (`?filter=…`), which stays on the same page. Needs the router.
 */
export const usePageTop = (mainRef: RefObject<HTMLElement | null>): void => {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const shownPath = useRef(pathname);
  // Before paint, so the new page never flashes at the old scroll position.
  useLayoutEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (navigationType === 'POP' || hash) return;
    window.scrollTo(0, 0);
    const main = mainRef.current;
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
  }, [pathname, hash, navigationType, mainRef]);
};

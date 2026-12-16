import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Starts the daily word when the address asks for it (`?play=daily`) and the game is ready, then drops the request from
 * the address, so going back or reloading doesn't start it again (a running challenge resumes on its own).
 */
export const useAutoStartDaily = (ready: boolean, startDaily: () => void) => {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('play') === 'daily';
  // Started once per page, even if the address hasn't caught up yet.
  const started = useRef(false);

  useEffect(() => {
    if (!wanted || !ready || started.current) return;
    started.current = true;
    setParams(
      (current) => {
        current.delete('play');
        return current;
      },
      { replace: true },
    );
    startDaily();
  }, [wanted, ready, startDaily, setParams]);
};

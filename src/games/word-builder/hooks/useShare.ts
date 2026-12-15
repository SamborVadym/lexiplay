import { useEffect, useRef, useState } from 'react';
import type { ShareOutcome, ShareStatus } from '../types/share';

const MESSAGE_MS = 2500;
/** For a share that always passes its action to `run`: this one does nothing and shows nothing. */
const NOTHING = (): Promise<ShareOutcome> => Promise.resolve('cancelled');

/** Runs a share action; `status` says "copied", "downloaded" or "failed" for a moment afterwards (the share sheet needs no message). */
export const useShare = (action: () => Promise<ShareOutcome> = NOTHING) => {
  const [status, setStatus] = useState<ShareStatus>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** `override` replaces the action for this run (it still starts at once, so a tap's permission to open a tab is kept). */
  const run = async (override?: () => Promise<ShareOutcome>) => {
    const outcome = await (override ?? action)();
    clearTimeout(timer.current);
    if (outcome === 'shared' || outcome === 'cancelled') {
      setStatus('idle');
      return;
    }
    setStatus(outcome);
    timer.current = setTimeout(() => setStatus('idle'), MESSAGE_MS);
  };

  return { status, run };
};

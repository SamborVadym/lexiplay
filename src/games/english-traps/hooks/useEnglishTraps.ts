import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { toSeed } from '../../../utils/seededRandom';
import { loadTraps } from '../lib/traps';
import { initialTrapsState, isFinished, presentTrap, reduceTraps, summarizeTraps, TRAP_COUNT } from '../utils/traps';

/** A round of English Traps: 10 traps (from the database, or the bundled set), one answer each, a summary at the end. */
export const useEnglishTraps = () => {
  const client = useSupabase();
  const [state, dispatch] = useReducer(reduceTraps, initialTrapsState);
  const request = useRef(0);

  // A load that finishes after the person left must not start a round.
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const start = useCallback(async () => {
    request.current += 1;
    const id = request.current;
    dispatch({ type: 'loading' });
    const traps = await loadTraps(client, TRAP_COUNT, Math.random);
    if (id === request.current) dispatch({ type: 'loaded', traps, seed: toSeed(Math.random()) });
  }, [client]);

  const finished = isFinished(state);
  const presented = useMemo(() => {
    const trap = state.traps[state.step];
    return state.phase === 'playing' && trap ? presentTrap(trap, state.seed, state.step) : null;
  }, [state.phase, state.traps, state.seed, state.step]);
  const summary = useMemo(() => (finished ? summarizeTraps(state) : null), [finished, state]);

  return {
    phase: state.phase,
    step: state.step,
    total: state.traps.length || TRAP_COUNT,
    presented,
    picked: state.picks[state.step] ?? null,
    summary,
    start: () => void start(),
    pick: (index: number) => dispatch({ type: 'pick', index }),
    next: () => dispatch({ type: 'next' }),
  };
};

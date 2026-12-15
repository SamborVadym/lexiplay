import { useCallback, useMemo } from 'react';
import { useRecordResult } from '../../../hooks/useResults';
import { useAppStore } from '../../../store/appStore';
import { newClientId } from '../../../utils/pendingResults';
import { historyFromTests, toTestRecord } from '../utils/accountHistory';
import { addResult, getBestResult, HISTORY_KEY, HISTORY_LIMIT, isHistory, isNewBest } from '../utils/history';
import { useSessionState } from './useSessionState';
import type { TestResult } from '../types/results';

const EMPTY_HISTORY: TestResult[] = [];

/** What the account keeps besides the result itself. */
export type RecordExtras = { stopOnError: boolean; mistakes: number };

/**
 * The results: from the account when signed in (best over every test there), else the last ones of this tab.
 * Recording stores a finished test in the account too (or keeps it until sign-in).
 */
export const useHistory = () => {
  const [local, setLocal] = useSessionState(HISTORY_KEY, isHistory, EMPTY_HISTORY);
  const tests = useAppStore((state) => state.tests);
  const recordResult = useRecordResult();
  const all = useMemo(() => (tests ? historyFromTests(tests) : local), [tests, local]);
  const history = useMemo(() => all.slice(0, HISTORY_LIMIT), [all]);
  const best = useMemo(() => getBestResult(all), [all]);

  const record = useCallback(
    (result: TestResult, extras: RecordExtras) => {
      setLocal(addResult(local, result));
      void recordResult({ kind: 'typing-test', result: toTestRecord(result, { clientId: newClientId(), ...extras }) });
    },
    [local, setLocal, recordResult],
  );

  return { history, best, isNewBest: isNewBest(all), record };
};

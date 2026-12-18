import { useCallback, useMemo } from 'react';
import { useRecordResult } from '../../../hooks/useResults';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { newClientId } from '../../../utils/pendingResults';
import { sendPending } from '../../../lib/resultQueue';
import { finishTypingRun } from '../lib/typingRun';
import { historyFromTests, toTestRecord } from '../utils/accountHistory';
import { addResult, getBestResult, HISTORY_KEY, HISTORY_LIMIT, isHistory, isNewBest } from '../utils/history';
import { useSessionState } from './useSessionState';
import type { TestResult } from '../types/results';
import type { TypingCheck } from '../types/run';

const EMPTY_HISTORY: TestResult[] = [];

/** What the account keeps besides the result itself. */
export type RecordExtras = { stopOnError: boolean; mistakes: number };

/**
 * The results: from the account when signed in (best over every test there), else the last ones of this tab.
 * Recording stores a finished test in the account too (or keeps it until sign-in). A test that had a checked run is
 * sent to the database to be checked: the numbers it works out replace the browser's, and when it can't check the test
 * (refused, offline) the test is kept and sent later, which counts in the player's own stats but not on leaderboards.
 */
export const useHistory = () => {
  const [local, setLocal] = useSessionState(HISTORY_KEY, isHistory, EMPTY_HISTORY);
  const tests = useAppStore((state) => state.tests);
  const recordResult = useRecordResult();
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  const addTest = useAppStore((state) => state.addTest);
  const replaceTest = useAppStore((state) => state.replaceTest);
  const refreshTotals = useAppStore((state) => state.refreshTotals);
  const all = useMemo(() => (tests ? historyFromTests(tests) : local), [tests, local]);
  const history = useMemo(() => all.slice(0, HISTORY_LIMIT), [all]);
  const best = useMemo(() => getBestResult(all), [all]);

  const record = useCallback(
    (result: TestResult, extras: RecordExtras, check: TypingCheck | null = null) => {
      setLocal(addResult(local, result));
      const item = {
        kind: 'typing-test',
        result: toTestRecord(result, { clientId: check?.id ?? newClientId(), ...extras }),
      } as const;
      if (!check || !client || !signedIn) {
        void recordResult(item);
        return;
      }
      // Shown at once; the database's own numbers replace them when the check comes back.
      addTest(item.result);
      void (async () => {
        const end = { typed: check.typed, keystrokes: check.keystrokes, mistakes: extras.mistakes };
        const checked = (await check.started) ? await finishTypingRun(client, check.id, end) : null;
        if (checked) replaceTest(checked);
        else {
          await recordResult(item);
          // Not checked, so it is sent at once as "sent later": the account's own totals and records count it right
          // away, instead of when the person next signs in. If that fails too (offline) it keeps waiting.
          if ((await sendPending(client)) > 0) refreshTotals();
        }
      })();
    },
    [local, setLocal, recordResult, client, signedIn, addTest, replaceTest, refreshTotals],
  );

  return { history, best, isNewBest: isNewBest(all), record };
};

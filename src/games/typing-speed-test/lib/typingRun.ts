import type { SupabaseClient } from '@supabase/supabase-js';
import type { TypingTestRecord } from '../../../types/results';
import { fromTestRow } from '../../../utils/resultRows';
import type { TypingRunEnd, TypingRunStart } from '../types/run';

/**
 * Starts a checked run on the server when the countdown begins, under the name the browser chose. Reports whether the
 * server took it; it never throws, and a run that didn't start only means the test is kept as "sent later".
 */
export const startTypingRun = async (client: SupabaseClient, run: string, start: TypingRunStart): Promise<boolean> => {
  try {
    const { error } = await client.rpc('start_typing_run', {
      p_run: run,
      p_duration: start.duration,
      p_variant: start.variant,
      p_stop_on_error: start.stopOnError,
      p_text: start.text,
    });
    return !error;
  } catch {
    return false;
  }
};

/**
 * Sends what was typed; the server works out the speed and accuracy itself and returns the test it stored (or null when
 * it refused or couldn't be reached).
 */
export const finishTypingRun = async (client: SupabaseClient, run: string, end: TypingRunEnd): Promise<TypingTestRecord | null> => {
  try {
    const { data, error } = await client.rpc('finish_typing_run', {
      p_run: run,
      p_typed: end.typed,
      p_keystrokes: end.keystrokes,
      p_mistakes: end.mistakes,
    });
    if (error) return null;
    const test = fromTestRow(data);
    return test !== null && test.clientId === run ? test : null;
  } catch {
    return null;
  }
};

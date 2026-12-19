import type { SupabaseClient } from '@supabase/supabase-js';
import type { PendingResult } from '../types/results';
import { addPending, readPending, removePending } from '../utils/pendingResults';
import { saveResult, saveResults } from './results';

/**
 * The one way games store a finished result. Signed in, it goes to the account at once; signed out, or when that write
 * fails (offline), it waits in the browser and is sent later by `sendPending`. Never throws.
 * A typing test is never written live from here: the database accepts a live one only from a checked run
 * (`finish_typing_run`), so what reaches this function waits and is sent as "sent later".
 */
export const recordResult = async (client: SupabaseClient | null, signedIn: boolean, item: PendingResult): Promise<void> => {
  if (client && signedIn && item.kind === 'word-builder' && (await saveResults(client, [item], false))) return;
  addPending(item);
};

/**
 * Sends the results waiting in the browser to the signed-in person's account, as "sent later" (they count in the
 * person's own stats, not on leaderboards). Each one that arrived is taken out; the rest wait for the next try.
 * When the database refuses the batch, the results go one by one, so a result it will never accept (over the
 * 50-a-day limit, or too fast) is dropped instead of blocking all the others for the rest of the tab's life.
 * Reports how many were sent.
 */
export const sendPending = async (client: SupabaseClient): Promise<number> => {
  const pending = readPending();
  if (pending.length === 0) return 0;
  if (await saveResults(client, pending, true)) {
    removePending(pending.map(({ result }) => result.clientId));
    return pending.length;
  }
  const done: string[] = [];
  let sent = 0;
  for (const item of pending) {
    const outcome = await saveResult(client, item, true);
    // No connection: stop here, the rest wait for the next try.
    if (outcome === 'offline') break;
    done.push(item.result.clientId);
    if (outcome === 'saved') sent += 1;
  }
  removePending(done);
  return sent;
};

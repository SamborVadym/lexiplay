import type { SupabaseClient } from '@supabase/supabase-js';
import { sendPending } from './resultQueue';
import { fetchRounds, fetchTests } from './results';

/**
 * Brings the account up to date after signing in (or coming back online): first the results that waited in the
 * browser are sent, then the person's results are read back, so stats include what was just sent. Each is null when
 * it can't be read.
 */
export const syncAccount = async (client: SupabaseClient) => {
  await sendPending(client);
  const [rounds, tests] = await Promise.all([fetchRounds(client), fetchTests(client)]);
  return { rounds, tests };
};

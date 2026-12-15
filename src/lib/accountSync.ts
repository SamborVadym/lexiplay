import type { SupabaseClient } from '@supabase/supabase-js';
import { sendPending } from './resultQueue';
import { fetchRounds } from './results';

/**
 * Brings the account up to date after signing in (or coming back online): first the results that waited in the
 * browser are sent, then the person's rounds are read back, so stats include what was just sent. Null when the
 * rounds can't be read.
 */
export const syncAccount = async (client: SupabaseClient) => {
  await sendPending(client);
  return fetchRounds(client);
};

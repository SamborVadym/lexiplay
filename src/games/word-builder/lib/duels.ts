import type { SupabaseClient } from '@supabase/supabase-js';
import type { CheckedStart } from '../types/checked';
import type { DuelView } from '../types/duel';
import { parseCheckedStart } from '../utils/checked';
import { parseDuel } from '../utils/duel';

const call = async (client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<{ ok: boolean; data: unknown }> => {
  try {
    const { data, error } = await client.rpc(name, args);
    return { ok: !error, data: error ? null : data };
  } catch {
    return { ok: false, data: null };
  }
};

/** A new duel; its id, or null when it can't be made (for example the 20 a day are used). */
export const createDuel = async (client: SupabaseClient): Promise<string | null> => {
  const { data } = await call(client, 'create_duel');
  return typeof data === 'string' ? data : null;
};

/**
 * A duel as the viewer sees it. Signed in, opening it joins it when it has no opponent yet. `missing` when there is
 * no such duel, null when it can't be read.
 */
export const openDuel = async (client: SupabaseClient, id: string, signedIn: boolean): Promise<DuelView | 'missing' | null> => {
  const { ok, data } = await call(client, signedIn ? 'join_duel' : 'get_duel', { p_duel: id });
  if (!ok) return null;
  return data === null ? 'missing' : parseDuel(data);
};

/** Starts (or resumes) the viewer's turn; null when it can't. */
export const startDuelTurn = async (client: SupabaseClient, id: string): Promise<CheckedStart | null> =>
  parseCheckedStart((await call(client, 'start_duel_turn', { p_duel: id })).data);

/** A rematch of a finished duel (the same one if the other player asked first); its id, or null when it can't. */
export const rematchDuel = async (client: SupabaseClient, id: string): Promise<string | null> => {
  const { data } = await call(client, 'rematch_duel', { p_duel: id });
  return typeof data === 'string' ? data : null;
};

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Identity, IdentitySave } from '../types/profile';

/** Postgres error codes: 23505 = the nickname is taken (unique index), 23514 = a check constraint refused a value. */
export const saveIdentity = async (client: SupabaseClient, userId: string, identity: Identity): Promise<IdentitySave> => {
  try {
    const { error } = await client
      .from('profiles')
      .update({ first_name: identity.firstName, last_name: identity.lastName, nickname: identity.nickname })
      .eq('id', userId);
    if (!error) return 'saved';
    const { code } = error as { code?: string };
    if (code === '23505') return 'taken';
    return code === '23514' ? 'invalid' : 'failed';
  } catch {
    return 'failed';
  }
};

/**
 * Whether a nickname can be taken now (valid, free, not held for someone else); works signed out, for the sign-up form.
 * null = couldn't ask (offline): the form goes on, and the database leaves out a nickname that turns out to be taken.
 */
export const isNicknameAvailable = async (client: SupabaseClient, nickname: string): Promise<boolean | null> => {
  try {
    const { data, error } = await client.rpc('nickname_available', { p_nickname: nickname });
    return error || typeof data !== 'boolean' ? null : data;
  } catch {
    return null;
  }
};

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Identity, IdentitySave } from '../types/profile';

const EMPTY: Identity = { firstName: null, lastName: null, nickname: null };

const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);

/** The signed-in person's name and nickname; all null when not set or unreadable. */
export const fetchIdentity = async (client: SupabaseClient, userId: string): Promise<Identity> => {
  try {
    const { data, error } = await client
      .from('profiles')
      .select('first_name, last_name, nickname')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return EMPTY;
    const row = data as Record<string, unknown>;
    return { firstName: text(row['first_name']), lastName: text(row['last_name']), nickname: text(row['nickname']) };
  } catch {
    return EMPTY;
  }
};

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

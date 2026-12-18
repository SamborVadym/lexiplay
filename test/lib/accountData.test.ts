import type { SupabaseClient } from '@supabase/supabase-js';
import { deleteMyAccount, deleteMyResults, exportData } from '../../src/lib/accountData';
import { removeAllAvatars } from '../../src/lib/avatars';
import { exportFileName } from '../../src/utils/accountData';

const ACCOUNT = { id: 'u1', email: 'olena@example.com' };

/** A client whose `word_builder_rounds` read answers with these pages, in order; other tables are empty. */
const reading = (pages: unknown[][], profile: unknown = { id: 'u1' }) => {
  const queue = [...pages];
  const range = jest.fn(async () => ({ data: queue.shift() ?? [], error: null }));
  const empty = async () => ({ data: [], error: null });
  return {
    range,
    client: {
      from: (table: string) => ({
        select: () => ({
          order: () => ({ range: table === 'word_builder_rounds' ? range : empty }),
          eq: () => ({ maybeSingle: async () => ({ data: profile, error: null }) }),
        }),
      }),
    } as unknown as SupabaseClient,
  };
};

describe('account data', () => {
  it('reads a long table page by page', async () => {
    const full = Array.from({ length: 1000 }, (_, index) => ({ index }));
    const { client, range } = reading([full, [{ index: 1000 }]]);
    const data = await exportData(client, ACCOUNT, new Date('2026-12-16T10:00:00Z'));
    expect(range).toHaveBeenCalledWith(1000, 1999);
    expect(data?.exportedAt).toBe('2026-12-16T10:00:00.000Z');
    expect(data?.wordBuilderRounds).toHaveLength(1001);
    expect(data?.typingTests).toEqual([]);
    expect(data?.challengeSessions).toEqual([]);
    expect(data?.collectedWords).toEqual([]);
    expect(data?.duels).toEqual([]);
    expect(data?.profile).toEqual({ id: 'u1' });
  });

  it('gives nothing when a part can’t be read', async () => {
    const refusing = {
      from: () => ({
        select: () => ({
          order: () => ({ range: async () => ({ data: null, error: { message: 'no' } }) }),
          eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
        }),
      }),
    } as unknown as SupabaseClient;
    expect(await exportData(refusing, ACCOUNT)).toBeNull();
    const noProfile = {
      from: () => ({
        select: () => ({
          order: () => ({ range: async () => ({ data: [], error: null }) }),
          eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: 'no' } }) }),
        }),
      }),
    } as unknown as SupabaseClient;
    expect(await exportData(noProfile, ACCOUNT)).toBeNull();
    const throwing = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;
    expect(await exportData(throwing, ACCOUNT)).toBeNull();
  });

  it('reports failed deletions', async () => {
    const throwing = { rpc: () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient;
    expect(await deleteMyResults(throwing)).toBe(false);
    const noFiles = {
      rpc: async () => ({ error: null }),
      storage: { from: () => ({ list: async () => ({ data: [], error: null }), remove: jest.fn() }) },
    } as unknown as SupabaseClient;
    expect(await deleteMyAccount(noFiles, 'u1')).toBe(true);
  });

  it('removes photo files only when it can', async () => {
    const failing = { storage: { from: () => ({ list: async () => ({ data: [{ name: 'a.webp' }], error: null }), remove: async () => ({ error: { message: 'no' } }) }) } };
    expect(await removeAllAvatars(failing as unknown as SupabaseClient, 'u1')).toBe(false);
    const throwing = { storage: { from: () => { throw new Error('offline'); } } };
    expect(await removeAllAvatars(throwing as unknown as SupabaseClient, 'u1')).toBe(false);
  });

  it('names the file after the day', () => {
    expect(exportFileName(new Date('2026-12-16T10:00:00Z'))).toBe('sokeeable-data-2026-12-16.json');
  });
});

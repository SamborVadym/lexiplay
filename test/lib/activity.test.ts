import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchActivity } from '../../src/lib/activity';

const client = (answer: () => Promise<unknown>) => ({ rpc: jest.fn(answer) }) as unknown as SupabaseClient & { rpc: jest.Mock };

describe('fetchActivity', () => {
  it('asks for the days in the given time zone and reads them', async () => {
    const supabase = client(async () => ({ data: [{ day: '2026-12-19', count: 3 }], error: null }));
    expect(await fetchActivity(supabase, 'Europe/Kyiv')).toEqual(new Map([['2026-12-19', 3]]));
    expect(supabase.rpc).toHaveBeenCalledWith('my_activity', { p_tz: 'Europe/Kyiv' });
  });

  it('is null when the database refuses, answers oddly or cannot be reached', async () => {
    expect(await fetchActivity(client(async () => ({ data: null, error: { message: 'no' } })), 'UTC')).toBeNull();
    expect(await fetchActivity(client(async () => ({ data: 'x', error: null })), 'UTC')).toBeNull();
    expect(await fetchActivity(client(() => Promise.reject(new Error('offline'))), 'UTC')).toBeNull();
  });
});

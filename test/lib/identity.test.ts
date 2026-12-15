import type { SupabaseClient } from '@supabase/supabase-js';
import { saveIdentity } from '../../src/lib/identity';
import { fakeSupabase } from '../mocks/fakeSupabase';

const identity = { firstName: 'Olena', lastName: null, nickname: 'olena_k' };
const failingWith = (code?: string) =>
  ({ from: () => ({ update: () => ({ eq: async () => ({ error: { code, message: 'no' } }) }) }) }) as unknown as SupabaseClient;
const throwing = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;

describe('identity storage', () => {
  it('saves, and tells a taken nickname from other refusals', async () => {
    const fake = fakeSupabase();
    expect(await saveIdentity(fake.client, 'u1', identity)).toBe('saved');
    expect(fake.updates).toEqual([{ first_name: 'Olena', last_name: null, nickname: 'olena_k' }]);
    expect(await saveIdentity(failingWith('23505'), 'u1', identity)).toBe('taken');
    expect(await saveIdentity(failingWith('23514'), 'u1', identity)).toBe('invalid');
    expect(await saveIdentity(failingWith(), 'u1', identity)).toBe('failed');
    expect(await saveIdentity(throwing, 'u1', identity)).toBe('failed');
  });
});

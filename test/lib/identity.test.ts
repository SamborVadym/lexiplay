import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchIdentity, saveIdentity } from '../../src/lib/identity';
import { fakeSupabase } from '../mocks/fakeSupabase';

const identity = { firstName: 'Olena', lastName: null, nickname: 'olena_k' };
const failingWith = (code?: string) =>
  ({ from: () => ({ update: () => ({ eq: async () => ({ error: { code, message: 'no' } }) }) }) }) as unknown as SupabaseClient;
const throwing = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;

describe('identity storage', () => {
  it('reads the name and nickname', async () => {
    const fake = fakeSupabase({ profile: { first_name: 'Olena', last_name: '', nickname: 'olena_k' } });
    expect(await fetchIdentity(fake.client, 'u1')).toEqual(identity);
  });

  it('is empty when nothing can be read', async () => {
    const empty = { firstName: null, lastName: null, nickname: null };
    expect(await fetchIdentity(fakeSupabase({ profile: null }).client, 'u1')).toEqual(empty);
    expect(await fetchIdentity(fakeSupabase({ profileError: true }).client, 'u1')).toEqual(empty);
    expect(await fetchIdentity(throwing, 'u1')).toEqual(empty);
  });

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

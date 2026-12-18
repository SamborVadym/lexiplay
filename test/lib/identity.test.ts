import type { SupabaseClient } from '@supabase/supabase-js';
import { isNicknameAvailable, saveIdentity } from '../../src/lib/identity';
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

describe('isNicknameAvailable', () => {
  it('asks the database, and says null when it cannot tell', async () => {
    const fake = fakeSupabase();
    expect(await isNicknameAvailable(fake.client, 'olena')).toBe(true);
    expect(fake.rpc).toHaveBeenCalledWith('nickname_available', { p_nickname: 'olena' });
    fake.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await isNicknameAvailable(fake.client, 'olena')).toBe(false);
    fake.rpc.mockResolvedValueOnce({ data: null, error: { message: 'missing' } });
    expect(await isNicknameAvailable(fake.client, 'olena')).toBeNull();
    fake.rpc.mockRejectedValueOnce(new Error('offline'));
    expect(await isNicknameAvailable(fake.client, 'olena')).toBeNull();
  });
});

import type { SupabaseClient } from '@supabase/supabase-js';
import { saveRole } from '../../src/lib/roles';
import { fakeSupabase } from '../mocks/fakeSupabase';

describe('role storage', () => {
  it('writes the role and reports whether it worked', async () => {
    const fake = fakeSupabase();
    expect(await saveRole(fake.client, 'u1', 'teacher')).toBe(true);
    expect(fake.updates).toEqual([{ role: 'teacher' }]);

    const refusing = { from: () => ({ update: () => ({ eq: async () => ({ error: { code: '23514', message: 'no' } }) }) }) };
    expect(await saveRole(refusing as unknown as SupabaseClient, 'u1', 'student')).toBe(false);
    const offline = { from: () => { throw new Error('offline'); } };
    expect(await saveRole(offline as unknown as SupabaseClient, 'u1', 'student')).toBe(false);
  });
});

import { authRedirectUrl, readSupabaseConfig } from '../../src/utils/supabaseConfig';

describe('Supabase config', () => {
  const env = { VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: ' sb_publishable_x ' };

  it('reads the URL and the publishable key', () => {
    expect(readSupabaseConfig(env)).toEqual({ url: 'https://abc.supabase.co', key: 'sb_publishable_x', google: false });
    expect(readSupabaseConfig({ ...env, VITE_AUTH_GOOGLE: 'true' })?.google).toBe(true);
  });

  it('is null when a value is missing or wrong, so the site runs without sign-in', () => {
    expect(readSupabaseConfig({})).toBeNull();
    expect(readSupabaseConfig({ ...env, VITE_SUPABASE_URL: 'abc.supabase.co' })).toBeNull();
    expect(readSupabaseConfig({ ...env, VITE_SUPABASE_PUBLISHABLE_KEY: '  ' })).toBeNull();
    expect(readSupabaseConfig({ ...env, VITE_SUPABASE_PUBLISHABLE_KEY: 1 })).toBeNull();
  });

  it('sends the visitor back to the page they are on', () => {
    expect(authRedirectUrl({ origin: 'https://samborvadym.github.io', pathname: '/sokeeable/' })).toBe(
      'https://samborvadym.github.io/sokeeable/',
    );
  });
});

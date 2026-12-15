import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthLanding } from '../types/auth';
import { readAuthLanding } from '../utils/authLanding';
import { authRedirectUrl, readSupabaseConfig } from '../utils/supabaseConfig';

/** Not covered by tests (it reads `import.meta.env`): keep it this small. Everything else takes the client as an argument. */
const config = readSupabaseConfig(import.meta.env);

export const googleEnabled = config?.google ?? false;

/** Read before the client takes the tokens out of the address. A failed link's error is removed from the address here. */
export const authLanding: AuthLanding | null = config ? readAuthLanding(window.location) : null;
if (authLanding === 'linkExpired' || authLanding === 'linkFailed') {
  window.history.replaceState(window.history.state, '', authRedirectUrl(window.location));
}

/**
 * The one Supabase client, or null when the env vars are missing (the site then works without accounts).
 * The sign-in session is kept in sessionStorage like everything else, so it ends when the tab closes.
 * Implicit flow, not PKCE: the confirmation link usually opens in a new tab, which has no PKCE verifier in its
 * sessionStorage, so PKCE would fail there; with the implicit flow the link signs the visitor in in any tab.
 */
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.key, {
      auth: {
        storage: window.sessionStorage,
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

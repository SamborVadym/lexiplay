import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readSupabaseConfig } from '../utils/supabaseConfig';

/** Not covered by tests (it reads `import.meta.env`): keep it this small. Everything else takes the client as an argument. */
const config = readSupabaseConfig(import.meta.env);

export const googleEnabled = config?.google ?? false;

/**
 * The one Supabase client, or null when the env vars are missing (the site then works without accounts).
 * The sign-in session is kept in sessionStorage like everything else, so it ends when the tab closes.
 */
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.key, {
      auth: { storage: window.sessionStorage, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

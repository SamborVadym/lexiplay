export type SupabaseConfig = {
  url: string;
  /** The publishable key (public by design; Row Level Security protects the data). */
  key: string;
  /** Whether to offer "Continue with Google" (the provider must be enabled in Supabase first). */
  google: boolean;
};

/** Reads the `VITE_SUPABASE_*` env vars; null when they are missing, so the site then simply has no sign-in. */
export const readSupabaseConfig = (env: Readonly<Record<string, unknown>>): SupabaseConfig | null => {
  const url = env['VITE_SUPABASE_URL'];
  const key = env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (typeof url !== 'string' || !/^https?:\/\/\S+$/.test(url) || typeof key !== 'string' || key.trim() === '') return null;
  return { url, key: key.trim(), google: env['VITE_AUTH_GOOGLE'] === 'true' };
};

/** Where Supabase sends the visitor back after Google or an email link: the page they are on, without query or hash. */
export const authRedirectUrl = ({ origin, pathname }: Pick<Location, 'origin' | 'pathname'>): string => `${origin}${pathname}`;

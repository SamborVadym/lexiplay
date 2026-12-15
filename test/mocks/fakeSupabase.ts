import type { SupabaseClient } from '@supabase/supabase-js';

type User = { id: string; email?: string };
type Session = { user: User } | null;
type Listener = (event: string, session: Session) => void;
type Result = { data?: unknown; error: { code?: string; message: string } | null };

type Options = {
  /** The session Supabase has stored when the app starts. */
  session?: Session;
  /** The `profiles` row; null = no row. */
  profile?: Record<string, unknown> | null;
  profileError?: boolean;
};

/** Just enough of a Supabase client for the app: auth events, the sign-in calls and the `profiles` table. */
export const fakeSupabase = ({ session = null, profile = { english_level: null, ui_language: null }, profileError = false }: Options = {}) => {
  let listener: Listener | null = null;
  const updates: unknown[] = [];

  const emit = (event: string, next: Session) => listener?.(event, next);

  const auth = {
    onAuthStateChange: jest.fn((callback: Listener) => {
      listener = callback;
      // Like Supabase: the stored session is reported right after subscribing, not during the call.
      void Promise.resolve().then(() => listener?.('INITIAL_SESSION', session));
      return { data: { subscription: { unsubscribe: jest.fn(() => (listener = null)) } } };
    }),
    signInWithPassword: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    signUp: jest.fn(async (): Promise<Result> => ({ data: { session: null }, error: null })),
    resend: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    signInWithOAuth: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    signOut: jest.fn(async (): Promise<Result> => {
      emit('SIGNED_OUT', null);
      return { error: null };
    }),
  };

  const from = jest.fn(() => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async (): Promise<Result> =>
          profileError ? { data: null, error: { message: 'relation "profiles" does not exist' } } : { data: profile, error: null },
      }),
    }),
    update: (update: unknown) => ({
      eq: async (): Promise<Result> => {
        updates.push(update);
        return { error: null };
      },
    }),
  }));

  return { client: { auth, from } as unknown as SupabaseClient, auth, from, emit, updates };
};

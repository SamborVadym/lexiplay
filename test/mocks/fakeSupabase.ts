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
  /** What was added to which table (results). */
  const upserts: Array<{ table: string; rows: unknown }> = [];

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
    updateUser: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    resend: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    signInWithOAuth: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    signOut: jest.fn(async (): Promise<Result> => {
      emit('SIGNED_OUT', null);
      return { error: null };
    }),
  };

  const from = jest.fn((table: string) => ({
    upsert: async (rows: unknown): Promise<Result> => {
      upserts.push({ table, rows });
      return { error: null };
    },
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

  const bucket = {
    getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/avatars/${path}` } }),
    upload: jest.fn(async (): Promise<Result> => ({ data: {}, error: null })),
    remove: jest.fn(async (): Promise<Result> => ({ data: [], error: null })),
  };
  const storage = { from: jest.fn(() => bucket) };

  return { client: { auth, from, storage } as unknown as SupabaseClient, auth, from, storage, bucket, emit, updates, upserts };
};

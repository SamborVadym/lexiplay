import type { SupabaseClient } from '@supabase/supabase-js';

type User = { id: string; email?: string; is_anonymous?: boolean };
type Session = { user: User } | null;
type Listener = (event: string, session: Session) => void;
type Result = { data?: unknown; error: { code?: string; message: string } | null };

type Options = {
  /** The session Supabase has stored when the app starts. */
  session?: Session;
  /** The `profiles` row; null = no row. */
  profile?: Record<string, unknown> | null;
  profileError?: boolean;
  /** Rows already in other tables (results, saved words), by table name. */
  tables?: Record<string, Array<Record<string, unknown>>>;
};

/** Just enough of a Supabase client for the app: auth events, the sign-in calls and the `profiles` table. */
export const fakeSupabase = ({
  session = null,
  profile = { english_level: null, ui_language: null, nickname: 'Tester' },
  profileError = false,
  tables = {},
}: Options = {}) => {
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
    signInAnonymously: jest.fn(async (): Promise<Result> => {
      emit('SIGNED_IN', { user: { id: 'guest-1', is_anonymous: true } });
      return { data: {}, error: null };
    }),
    signOut: jest.fn(async (): Promise<Result> => {
      emit('SIGNED_OUT', null);
      return { error: null };
    }),
  };

  /** Rows of the other tables: what was there at the start plus what was added; reads give them back as they are. */
  const rowsOf = (table: string) => (tables[table] ??= []);
  /** A read of a table: awaitable as it is, or after `order` and `limit`, like the real query builder. */
  const read = (table: string) => {
    const result = async (): Promise<Result> => ({ data: [...rowsOf(table)], error: null });
    const range = async (from: number, to: number): Promise<Result> => ({ data: rowsOf(table).slice(from, to + 1), error: null });
    const query = { order: () => query, limit: result, range, then: (resolve: (value: Result) => void) => void result().then(resolve) };
    return query;
  };

  const from = jest.fn((table: string) => ({
    upsert: async (rows: unknown): Promise<Result> => {
      upserts.push({ table, rows });
      rowsOf(table).unshift(...(rows as Array<Record<string, unknown>>));
      return { error: null };
    },
    delete: () => ({
      eq: async (column: string, value: unknown): Promise<Result> => {
        tables[table] = rowsOf(table).filter((row) => row[column] !== value);
        return { error: null };
      },
    }),
    select: () => ({
      ...read(table),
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
    list: jest.fn(async (): Promise<Result> => ({ data: [], error: null })),
  };
  const storage = { from: jest.fn(() => bucket) };
  /** Database functions: every nickname is free unless a test says otherwise; the others answer as if they weren't there. */
  const rpc = jest.fn(
    async (name: string, _args?: unknown): Promise<Result> =>
      name === 'nickname_available' ? { data: true, error: null } : { data: null, error: { message: `no function ${name}` } },
  );

  return {
    client: { auth, from, storage, rpc } as unknown as SupabaseClient,
    auth,
    from,
    storage,
    rpc,
    bucket,
    emit,
    updates,
    upserts,
    tables,
  };
};

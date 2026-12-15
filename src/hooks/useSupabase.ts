import type { SupabaseClient } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

/** The Supabase client, set by `App`; null where Supabase isn't configured (and in tests that don't give one). */
export const SupabaseContext = createContext<SupabaseClient | null>(null);

export const useSupabase = (): SupabaseClient | null => useContext(SupabaseContext);

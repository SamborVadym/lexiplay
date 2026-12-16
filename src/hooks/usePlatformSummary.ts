import { useEffect, useState } from 'react';
import { fetchSummary } from '../lib/platformStats';
import type { PlatformSummary } from '../types/stats';
import { useSupabase } from './useSupabase';

/** The platform's totals, read once; null while loading, when they can't be read, or without Supabase. */
export const usePlatformSummary = (): PlatformSummary | null => {
  const client = useSupabase();
  const [summary, setSummary] = useState<PlatformSummary | null>(null);
  useEffect(() => {
    if (!client) return undefined;
    let current = true;
    void fetchSummary(client).then((value) => {
      if (current) setSummary(value);
    });
    return () => {
      current = false;
    };
  }, [client]);
  return summary;
};

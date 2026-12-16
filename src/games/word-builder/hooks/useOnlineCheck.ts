import { useMemo } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { checkWordOnlineIfKnown } from '../data/words';
import type { LookupResult } from '../types/network';
import { createExtraWordLookup } from '../utils/extraWords';

/** The online check for a word missing from the offline list: only extra words (stored in the database) may be confirmed. */
export const useOnlineCheck = (): ((word: string) => Promise<LookupResult>) => {
  const client = useSupabase();
  return useMemo(() => {
    const isExtra = createExtraWordLookup(client);
    return (word: string) => checkWordOnlineIfKnown(word, isExtra);
  }, [client]);
};

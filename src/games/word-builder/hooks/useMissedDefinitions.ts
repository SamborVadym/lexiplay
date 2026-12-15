import { useEffect, useState } from 'react';
import type { DefinitionResult } from '../types/definitions';
import { fetchDefinition } from '../utils/definitions';

/** Loads the definitions of the missed words one at a time (to go easy on the free dictionary API); cached per tab. */
export const useMissedDefinitions = (
  words: readonly string[],
  fetcher: (word: string) => Promise<DefinitionResult> = fetchDefinition,
): Readonly<Record<string, DefinitionResult>> => {
  const [results, setResults] = useState<Record<string, DefinitionResult>>({});
  const key = words.join(' ');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      for (const word of key.split(' ').filter((w) => w !== '')) {
        const result = await fetcher(word);
        if (cancelled) return;
        setResults((current) => ({ ...current, [word]: result }));
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [key, fetcher]);

  return results;
};

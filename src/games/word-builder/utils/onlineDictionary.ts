import type { FetchDeps, LookupResult } from '../types/network';
import { cacheLookup, getCachedLookup } from './wordCache';

export const DICTIONARY_API = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
export const LOOKUP_TIMEOUT_MS = 4000;

/** Asks the free dictionaryapi.dev. Any failure, timeout or rate limit is "unavailable", never an exception. */
export const lookupOnline = async (
  word: string,
  { fetchFn = (...args) => fetch(...args), timeoutMs = LOOKUP_TIMEOUT_MS }: FetchDeps = {},
): Promise<LookupResult> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(`${DICTIONARY_API}${encodeURIComponent(word)}`, { signal: controller.signal });
    if (response.status === 200) return 'found';
    if (response.status === 404) return 'missing';
    return 'unavailable';
  } catch {
    return 'unavailable';
  } finally {
    clearTimeout(timer);
  }
};

/** Cache first, then the network. Only definite answers are cached. */
export const checkWordOnline = async (word: string, deps: FetchDeps = {}): Promise<LookupResult> => {
  const cached = getCachedLookup(word, deps.storage);
  if (cached !== null) return cached ? 'found' : 'missing';
  const result = await lookupOnline(word, deps);
  if (result !== 'unavailable') cacheLookup(word, result === 'found', deps.storage);
  return result;
};

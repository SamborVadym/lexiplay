export type LookupResult = 'found' | 'missing' | 'unavailable';

/** Injectable pieces of the online lookups (for tests): the fetch function, the cache storage and the timeout. */
export type FetchDeps = { fetchFn?: typeof fetch; storage?: Storage; timeoutMs?: number };

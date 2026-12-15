import {
  checkWordOnline,
  DICTIONARY_API,
  lookupOnline,
} from '../../../../src/games/word-builder/utils/onlineDictionary';

const respond = (status: number) => jest.fn(() => Promise.resolve({ status } as Response));

describe('lookupOnline', () => {
  it('queries dictionaryapi.dev and maps 200 to found', async () => {
    const fetchFn = respond(200);
    expect(await lookupOnline('rare', { fetchFn })).toBe('found');
    expect(fetchFn).toHaveBeenCalledWith(`${DICTIONARY_API}rare`, expect.objectContaining({ signal: expect.anything() }));
  });

  it('maps 404 to missing', async () => {
    expect(await lookupOnline('zzzz', { fetchFn: respond(404) })).toBe('missing');
  });

  it('treats rate limits and server errors as unavailable', async () => {
    expect(await lookupOnline('rare', { fetchFn: respond(429) })).toBe('unavailable');
    expect(await lookupOnline('rare', { fetchFn: respond(500) })).toBe('unavailable');
  });

  it('treats network failures as unavailable', async () => {
    const fetchFn = jest.fn(() => Promise.reject(new TypeError('offline')));
    expect(await lookupOnline('rare', { fetchFn })).toBe('unavailable');
  });

  it('gives up after the timeout', async () => {
    jest.useFakeTimers();
    const fetchFn = jest.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const pending = lookupOnline('rare', { fetchFn, timeoutMs: 1000 });
    jest.advanceTimersByTime(1000);
    expect(await pending).toBe('unavailable');
    jest.useRealTimers();
  });

  it('uses the global fetch by default', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = respond(200) as unknown as typeof fetch;
    expect(await lookupOnline('rare')).toBe('found');
    globalThis.fetch = original;
  });
});

describe('checkWordOnline', () => {
  it('caches definite answers so the network is hit once', async () => {
    const fetchFn = respond(200);
    expect(await checkWordOnline('rare', { fetchFn })).toBe('found');
    expect(await checkWordOnline('rare', { fetchFn })).toBe('found');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('serves cached misses too', async () => {
    const fetchFn = respond(404);
    expect(await checkWordOnline('zzzz', { fetchFn })).toBe('missing');
    expect(await checkWordOnline('zzzz', { fetchFn })).toBe('missing');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures, so the next try can succeed', async () => {
    const fetchFn = respond(429);
    expect(await checkWordOnline('rare', { fetchFn })).toBe('unavailable');
    expect(await checkWordOnline('rare', { fetchFn })).toBe('unavailable');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});

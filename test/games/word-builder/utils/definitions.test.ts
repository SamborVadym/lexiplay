import { cacheDefinition, getCachedDefinition } from '../../../../src/games/word-builder/utils/definitionCache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { clearStoredDefinitions, createStoredDefinitions, fetchDefinition, parseDefinitions } from '../../../../src/games/word-builder/utils/definitions';

const answer = [
  {
    word: 'rare',
    meanings: [
      { partOfSpeech: 'adjective', definitions: [{ definition: 'Not frequently occurring.' }, { definition: 'Other.' }] },
      { partOfSpeech: 'adjective', definitions: [{ definition: 'Duplicate part of speech.' }] },
      { partOfSpeech: 'verb', definitions: [{ definition: 'To rear up.' }] },
      { partOfSpeech: 'noun', definitions: [{ definition: 'A third one, cut off.' }] },
    ],
  },
];

const respond = (status: number, body: unknown = answer) =>
  jest.fn(() => Promise.resolve({ status, json: () => Promise.resolve(body) } as Response));

describe('parseDefinitions', () => {
  it('takes the first definition of the first two parts of speech', () => {
    expect(parseDefinitions(answer)).toEqual([
      { partOfSpeech: 'adjective', text: 'Not frequently occurring.' },
      { partOfSpeech: 'verb', text: 'To rear up.' },
    ]);
  });

  it('ignores unexpected shapes', () => {
    expect(parseDefinitions(null)).toEqual([]);
    expect(parseDefinitions({})).toEqual([]);
    expect(parseDefinitions([null, {}, { meanings: 'x' }, { meanings: [null, {}, { definitions: [] }] }])).toEqual([]);
    expect(parseDefinitions([{ meanings: [{ definitions: [{ definition: '' }] }, { definitions: [{ definition: 7 }] }] }])).toEqual(
      [],
    );
  });

  it('copes with a missing part of speech', () => {
    expect(parseDefinitions([{ meanings: [{ definitions: [{ definition: 'Something.' }] }] }])).toEqual([
      { partOfSpeech: '', text: 'Something.' },
    ]);
  });
});

describe('definition cache', () => {
  it('remembers found and missing words', () => {
    expect(getCachedDefinition('rare')).toBeUndefined();
    cacheDefinition('rare', [{ partOfSpeech: 'adjective', text: 'Uncommon.' }]);
    cacheDefinition('zzzz', null);
    expect(getCachedDefinition('rare')).toEqual([{ partOfSpeech: 'adjective', text: 'Uncommon.' }]);
    expect(getCachedDefinition('zzzz')).toBeNull();
  });

  it('survives corrupt data and a broken storage', () => {
    for (const bad of ['nope', '[1]', 'null', '{"rare":5}']) {
      sessionStorage.setItem('word-builder:definitions', bad);
      expect(getCachedDefinition('rare')).toBeUndefined();
    }
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as Storage;
    expect(() => cacheDefinition('rare', null, broken)).not.toThrow();
  });
});

describe('fetchDefinition', () => {
  it('fetches, parses and caches a definition', async () => {
    const fetchFn = respond(200);
    const result = await fetchDefinition('rare', { fetchFn });
    expect(result).toEqual({ status: 'found', entries: parseDefinitions(answer) });
    expect(fetchFn).toHaveBeenCalledWith(expect.stringContaining('/entries/en/rare'), expect.anything());
    await fetchDefinition('rare', { fetchFn });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('reports a missing definition for 404 or an empty answer, and caches it', async () => {
    const notFound = respond(404);
    expect(await fetchDefinition('zzzz', { fetchFn: notFound })).toEqual({ status: 'missing' });
    expect(await fetchDefinition('zzzz', { fetchFn: notFound })).toEqual({ status: 'missing' });
    expect(notFound).toHaveBeenCalledTimes(1);
    expect(await fetchDefinition('empty', { fetchFn: respond(200, []) })).toEqual({ status: 'missing' });
  });

  it('is unavailable for rate limits, server errors, bad JSON and network failures, and does not cache that', async () => {
    expect(await fetchDefinition('a1', { fetchFn: respond(429) })).toEqual({ status: 'unavailable' });
    expect(await fetchDefinition('a2', { fetchFn: respond(500) })).toEqual({ status: 'unavailable' });
    const badJson = jest.fn(() => Promise.resolve({ status: 200, json: () => Promise.reject(new Error('x')) } as Response));
    expect(await fetchDefinition('a3', { fetchFn: badJson })).toEqual({ status: 'unavailable' });
    const offline = jest.fn(() => Promise.reject(new TypeError('offline')));
    expect(await fetchDefinition('a4', { fetchFn: offline })).toEqual({ status: 'unavailable' });
    expect(getCachedDefinition('a1')).toBeUndefined();
  });

  it('gives up after the timeout', async () => {
    jest.useFakeTimers();
    const fetchFn = jest.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const pending = fetchDefinition('slow', { fetchFn, timeoutMs: 1000 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(await pending).toEqual({ status: 'unavailable' });
    jest.useRealTimers();
  });

  it('uses the global fetch by default', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = respond(200) as unknown as typeof fetch;
    expect((await fetchDefinition('rare')).status).toBe('found');
    globalThis.fetch = original;
  });
});

describe('definitions stored in the database', () => {
  const entries = [{ partOfSpeech: 'noun', text: 'A difficulty.' }];

  /** A client whose `words` table answers with `definitions` by word, or fails. */
  const clientWith = (rows: Record<string, unknown>, failure?: 'error' | 'throws') => {
    const from = jest.fn(() => ({
      select: () => ({
        eq: (_column: string, word: string) => {
          if (failure === 'throws') throw new Error('offline');
          return {
            maybeSingle: () =>
              Promise.resolve(
                failure === 'error'
                  ? { data: null, error: { message: 'no' } }
                  : { data: Object.hasOwn(rows, word) ? { definitions: rows[word] } : null, error: null },
              ),
          };
        },
      }),
    }));
    return { client: { from } as unknown as SupabaseClient, from };
  };

  beforeEach(() => clearStoredDefinitions());

  it('are asked once per word, also when there are none', async () => {
    const { client, from } = clientWith({ trouble: entries });
    const stored = createStoredDefinitions(client);
    expect(await stored('trouble')).toEqual(entries);
    expect(await stored('trouble')).toEqual(entries);
    expect(await stored('zzz')).toBeNull();
    expect(await stored('zzz')).toBeNull();
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('keep only well-formed entries, at most two', async () => {
    const messy = [{ partOfSpeech: 'noun', text: 'One.' }, 7, { partOfSpeech: 'verb', text: '' }, { partOfSpeech: 'verb', text: 'Two.' }, { partOfSpeech: 'adj', text: 'Three.' }];
    const stored = createStoredDefinitions(clientWith({ a: messy, b: 'text', c: [] }).client);
    expect(await stored('a')).toEqual([{ partOfSpeech: 'noun', text: 'One.' }, { partOfSpeech: 'verb', text: 'Two.' }]);
    expect(await stored('b')).toBeNull();
    expect(await stored('c')).toBeNull();
  });

  it('are none without a client, and a failed lookup is not remembered', async () => {
    expect(await createStoredDefinitions(null)('trouble')).toBeNull();
    expect(await createStoredDefinitions(clientWith({}, 'error').client)('trouble')).toBeNull();
    expect(await createStoredDefinitions(clientWith({}, 'throws').client)('trouble')).toBeNull();
    expect(await createStoredDefinitions(clientWith({ trouble: entries }).client)('trouble')).toEqual(entries);
  });

  it('come first, so the online dictionary is not asked for them', async () => {
    const fetchFn = respond(200);
    const result = await fetchDefinition('trouble', { fetchFn, storage: window.sessionStorage, stored: () => Promise.resolve(entries) });
    expect(result).toEqual({ status: 'found', entries });
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

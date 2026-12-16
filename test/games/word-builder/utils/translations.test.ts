import type { SupabaseClient } from '@supabase/supabase-js';
import { useRoundsStore } from '../../../../src/games/word-builder/store/roundsStore';
import type { DefinitionResult } from '../../../../src/games/word-builder/types/definitions';
import { clearTranslationCache, createTranslationLookup, fetchHelp } from '../../../../src/games/word-builder/utils/translations';

const definition: DefinitionResult = { status: 'found', entries: [{ partOfSpeech: 'noun', text: 'A thing.' }] };

/** A client whose `words` table answers with `rows` by word, or fails when `result` is given. */
const clientWith = (rows: Record<string, string | null>, result?: { error?: unknown; throws?: boolean }) => {
  const maybeSingle = jest.fn();
  const eq = jest.fn((_column: string, word: string) => {
    if (result?.throws) throw new Error('offline');
    maybeSingle.mockResolvedValue(
      result?.error ? { data: null, error: result.error } : { data: Object.hasOwn(rows, word) ? { translation_uk: rows[word] } : null, error: null },
    );
    return { maybeSingle };
  });
  const select = jest.fn(() => ({ eq }));
  const from = jest.fn(() => ({ select }));
  return { client: { from } as unknown as SupabaseClient, from, eq };
};

describe('createTranslationLookup', () => {
  beforeEach(() => {
    clearTranslationCache();
    useRoundsStore.setState({ rounds: {}, order: [] });
  });

  it('asks the words table once per word and remembers the answer, also when there is none', async () => {
    const { client, from } = clientWith({ kitchen: 'кухня' });
    const lookup = createTranslationLookup(client);
    expect(await lookup('kitchen')).toBe('кухня');
    expect(await lookup('kitchen')).toBe('кухня');
    expect(await lookup('zzz')).toBeNull();
    expect(await lookup('zzz')).toBeNull();
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('takes translations that came with a loaded round, without asking', async () => {
    useRoundsStore.getState().keep({ bigWord: 'kitchen', answers: ['kin'], translations: { kitchen: 'кухня', kin: 'рід' } });
    const { client, from } = clientWith({});
    expect(await createTranslationLookup(client)('kin')).toBe('рід');
    expect(from).not.toHaveBeenCalled();
  });

  it('treats an empty translation as none', async () => {
    const { client } = clientWith({ blank: '' });
    expect(await createTranslationLookup(client)('blank')).toBeNull();
  });

  it('has no translations without a client, and does not remember a failed lookup', async () => {
    expect(await createTranslationLookup(null)('kitchen')).toBeNull();
    const failing = clientWith({}, { error: { message: 'no' } });
    expect(await createTranslationLookup(failing.client)('kitchen')).toBeNull();
    const throwing = clientWith({}, { throws: true });
    expect(await createTranslationLookup(throwing.client)('kitchen')).toBeNull();
    const working = clientWith({ kitchen: 'кухня' });
    expect(await createTranslationLookup(working.client)('kitchen')).toBe('кухня');
  });
});

describe('fetchHelp', () => {
  const translation = jest.fn((word: string) => Promise.resolve(word === 'kitchen' ? 'кухня' : null));

  it('translates at pre-intermediate and below', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('kitchen', 'beginner', lookup, translation)).toEqual({ status: 'found', entries: [{ partOfSpeech: '', text: 'кухня' }] });
    expect(await fetchHelp('kitchen', 'pre-intermediate', lookup, translation)).toMatchObject({ status: 'found' });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('shows the definition above that level', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('kitchen', 'intermediate', lookup, translation)).toBe(definition);
  });

  it('falls back to the definition when there is no translation', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('zzz', 'beginner', lookup, translation)).toBe(definition);
    expect(lookup).toHaveBeenCalledWith('zzz');
  });

  it('uses the definition when there is no translation source at all', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('kitchen', 'beginner', lookup)).toBe(definition);
  });

  it('uses the online dictionary by default', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn(() => Promise.resolve({ status: 404 } as Response)) as unknown as typeof fetch;
    expect(await fetchHelp('qqqq', 'advanced')).toEqual({ status: 'missing' });
    globalThis.fetch = original;
  });
});

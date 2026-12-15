import type { DefinitionResult } from '../../../../src/games/word-builder/types/definitions';
import bigWords from '../../../../src/games/word-builder/data/big-words.json';
import validWords from '../../../../src/games/word-builder/data/valid-words.json';
import translations from '../../../../src/games/word-builder/data/word-translations.json';
import { fetchHelp, fetchTranslation } from '../../../../src/games/word-builder/utils/translations';

const definition: DefinitionResult = { status: 'found', entries: [{ partOfSpeech: 'noun', text: 'A thing.' }] };

describe('bundled translations', () => {
  const table = translations as Record<string, string>;
  const known = new Set<string>([...bigWords, ...(validWords as string[])]);

  it('cover every big word and every word of the offline dictionary, with no stray entries', () => {
    expect([...known].filter((word) => !table[word])).toEqual([]);
    expect(Object.keys(table).filter((word) => !known.has(word))).toEqual([]);
  });

  it('are short, one or two equivalents', () => {
    expect(Object.entries(table).filter(([, text]) => text.trim() === '' || text.length > 60)).toEqual([]);
  });
});

describe('fetchTranslation', () => {
  it('returns the Ukrainian translation, or null for an unknown word', async () => {
    expect(await fetchTranslation('kitchen')).toBe('кухня');
    expect(await fetchTranslation('zzz')).toBeNull();
    expect(await fetchTranslation('constructor')).toBeNull();
  });
});

describe('fetchHelp', () => {
  it('translates at pre-intermediate and below', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('kitchen', 'beginner', lookup)).toEqual({ status: 'found', entries: [{ partOfSpeech: '', text: 'кухня' }] });
    expect(await fetchHelp('kitchen', 'pre-intermediate', lookup)).toMatchObject({ status: 'found' });
    expect(lookup).not.toHaveBeenCalled();
  });

  it('shows the definition above that level', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('kitchen', 'intermediate', lookup)).toBe(definition);
  });

  it('falls back to the definition when there is no translation', async () => {
    const lookup = jest.fn(() => Promise.resolve(definition));
    expect(await fetchHelp('zzz', 'beginner', lookup)).toBe(definition);
    expect(lookup).toHaveBeenCalledWith('zzz');
  });

  it('uses the real definition lookup by default', async () => {
    expect(await fetchHelp('kitchen', 'advanced')).toMatchObject({ status: 'found' });
  });
});

import { cacheLookup, getCachedLookup } from '../../../../src/games/word-builder/utils/wordCache';

describe('wordCache', () => {
  it('returns null for unknown words', () => {
    expect(getCachedLookup('rare')).toBeNull();
  });

  it('remembers found and missing words in sessionStorage', () => {
    cacheLookup('rare', true);
    cacheLookup('zzzz', false);
    expect(getCachedLookup('rare')).toBe(true);
    expect(getCachedLookup('zzzz')).toBe(false);
    expect(sessionStorage.getItem('word-builder:online-lookups')).toContain('rare');
  });

  it('survives corrupt or odd stored data', () => {
    sessionStorage.setItem('word-builder:online-lookups', 'not json');
    expect(getCachedLookup('rare')).toBeNull();
    sessionStorage.setItem('word-builder:online-lookups', '[1]');
    expect(getCachedLookup('rare')).toBeNull();
    sessionStorage.setItem('word-builder:online-lookups', 'null');
    expect(getCachedLookup('rare')).toBeNull();
    sessionStorage.setItem('word-builder:online-lookups', '{"rare":"yes"}');
    expect(getCachedLookup('rare')).toBeNull();
  });

  it('does not throw when storage is unavailable', () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as Storage;
    expect(() => cacheLookup('rare', true, broken)).not.toThrow();
  });
});

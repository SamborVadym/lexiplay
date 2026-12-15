import { getSessionStorage, loadFromStorage, saveToStorage } from '../../../../src/games/typing-speed-test/utils/storage';

const isNumber = (value: unknown): value is number => typeof value === 'number';

describe('storage', () => {
  it('saves and loads JSON', () => {
    saveToStorage(sessionStorage, 'key', 5);
    expect(loadFromStorage(sessionStorage, 'key', isNumber, 0)).toBe(5);
  });

  it('falls back when missing, invalid or broken', () => {
    expect(loadFromStorage(sessionStorage, 'missing', isNumber, 1)).toBe(1);

    sessionStorage.setItem('key', '"text"');
    expect(loadFromStorage(sessionStorage, 'key', isNumber, 2)).toBe(2);

    sessionStorage.setItem('key', '{broken');
    expect(loadFromStorage(sessionStorage, 'key', isNumber, 3)).toBe(3);
  });

  it('ignores storage errors when saving', () => {
    const storage = { setItem: () => { throw new Error('full'); } } as unknown as Storage;
    expect(() => saveToStorage(storage, 'key', 1)).not.toThrow();
  });
});

describe('blocked storage', () => {
  it('getSessionStorage returns null when reading the property throws', () => {
    const spy = jest.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(getSessionStorage()).toBeNull();
    spy.mockRestore();
    expect(getSessionStorage()).toBe(window.sessionStorage);
  });

  it('load and save work without a storage', () => {
    expect(loadFromStorage(null, 'key', isNumber, 7)).toBe(7);
    expect(() => saveToStorage(null, 'key', 1)).not.toThrow();
  });
});

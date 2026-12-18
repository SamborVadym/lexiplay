import { STORAGE_PREFIX, storageKey } from '../../src/utils/storageKeys';

beforeEach(() => sessionStorage.clear());

describe('storageKey', () => {
  it('names the key with the site prefix', () => {
    expect(storageKey('settings')).toBe(`${STORAGE_PREFIX}settings`);
    expect(STORAGE_PREFIX).toBe('sokeeable:');
  });

  it('moves a value kept under the old name to the new key', () => {
    sessionStorage.setItem('lexiplay:settings', '{"theme":"light"}');
    expect(storageKey('settings')).toBe('sokeeable:settings');
    expect(sessionStorage.getItem('sokeeable:settings')).toBe('{"theme":"light"}');
    expect(sessionStorage.getItem('lexiplay:settings')).toBeNull();
  });

  it('keeps a newer value when both names are there', () => {
    sessionStorage.setItem('lexiplay:settings', 'old');
    sessionStorage.setItem('sokeeable:settings', 'new');
    storageKey('settings');
    expect(sessionStorage.getItem('sokeeable:settings')).toBe('new');
    expect(sessionStorage.getItem('lexiplay:settings')).toBeNull();
  });

  it('still names the key when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); } } as unknown as Storage;
    expect(storageKey('settings', blocked)).toBe('sokeeable:settings');
  });
});

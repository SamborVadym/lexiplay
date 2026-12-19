import { DEFAULT_SETTINGS, isPictureSettings, loadSettings, saveSettings, SETTINGS_KEY } from '../../../../src/games/picture-match/utils/settings';

describe('Picture Match settings', () => {
  it('accepts exactly what the game keeps', () => {
    expect(isPictureSettings({ group: 'food', sound: false })).toBe(true);
    expect(isPictureSettings({ group: 'cars', sound: false })).toBe(false);
    expect(isPictureSettings({ group: 'food', sound: 'yes' })).toBe(false);
    expect(isPictureSettings({ group: 'food', sound: true, extra: 1 })).toBe(false);
    expect(isPictureSettings(null)).toBe(false);
  });

  it('keeps them in the tab, with the defaults when nothing usable is there', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    saveSettings({ group: 'nature', sound: false });
    expect(loadSettings()).toEqual({ group: 'nature', sound: false });
    sessionStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('never fails when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } } as unknown as Storage;
    expect(loadSettings(blocked)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, blocked)).not.toThrow();
  });
});

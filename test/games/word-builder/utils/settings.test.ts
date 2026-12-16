import { DEFAULT_SETTINGS, isGameSettings, loadSettings, parseSettings, saveSettings } from '../../../../src/games/word-builder/utils/settings';

describe('parseSettings', () => {
  it('keeps valid values', () => {
    expect(parseSettings({ durationMinutes: 5, minWordLength: 4, animations: false, sound: false, level: 'elementary' })).toEqual({
      durationMinutes: 5,
      minWordLength: 4,
      animations: false,
      sound: false,
      level: 'elementary',
    });
  });

  it('falls back to the defaults for anything invalid', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('x')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ durationMinutes: 7, animations: 'no', sound: 0 })).toEqual(DEFAULT_SETTINGS);
  });
});

describe('loadSettings / saveSettings', () => {
  it('defaults to 3 minutes', () => {
    expect(loadSettings()).toEqual({ durationMinutes: 3, minWordLength: 3, animations: true, sound: true, level: 'intermediate' });
  });

  it('round-trips through sessionStorage', () => {
    const settings = { durationMinutes: 1, minWordLength: 5, animations: false, sound: true, level: 'beginner' } as const;
    saveSettings(settings);
    expect(loadSettings()).toEqual(settings);
  });

  it('turns the effects on for settings saved before they existed', () => {
    sessionStorage.setItem('word-builder:settings', JSON.stringify({ durationMinutes: 5, minWordLength: 4 }));
    expect(loadSettings()).toEqual({ durationMinutes: 5, minWordLength: 4, animations: true, sound: true, level: 'intermediate' });
  });

  it('ignores corrupt stored data', () => {
    sessionStorage.setItem('word-builder:settings', '{oops');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('survives storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as Storage;
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, broken)).not.toThrow();
  });
});

describe('isGameSettings', () => {
  it('accepts only exactly what the game keeps', () => {
    const own = { durationMinutes: 5, minWordLength: 4, animations: false, sound: true };
    expect(isGameSettings(own)).toBe(true);
    expect(isGameSettings({ ...own, durationMinutes: 7 })).toBe(false);
    expect(isGameSettings({ ...own, extra: 1 })).toBe(false);
    expect(isGameSettings('x')).toBe(false);
    expect(isGameSettings(null)).toBe(false);
  });
});

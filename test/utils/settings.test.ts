import { applySettings, DEFAULT_SETTINGS, loadSettings, parseSettings, saveSettings } from '../../src/utils/settings';

describe('settings', () => {
  it('falls back to defaults for invalid values', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ theme: 'pink', language: 'fr' })).toEqual({ theme: 'dark', language: 'uk' });
    expect(parseSettings({ theme: 'light', language: 'en' })).toEqual({ theme: 'light', language: 'en' });
  });

  it('saves and loads from sessionStorage', () => {
    saveSettings({ theme: 'light', language: 'en' });
    expect(sessionStorage.getItem('lexiplay:settings')).toContain('light');
    expect(loadSettings()).toEqual({ theme: 'light', language: 'en' });
  });

  it('never uses localStorage', () => {
    saveSettings({ theme: 'light', language: 'en' });
    expect(localStorage.length).toBe(0);
  });

  it('survives broken or blocked storage', () => {
    sessionStorage.setItem('lexiplay:settings', '{not json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    const blocked = { setItem: () => { throw new Error('full'); } } as unknown as Storage;
    expect(() => saveSettings(DEFAULT_SETTINGS, blocked)).not.toThrow();
  });

  it('puts theme, language and bar colour on the page', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000" />';
    applySettings({ theme: 'light', language: 'en' });
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#f8fafc');
    document.head.innerHTML = '';
    expect(() => applySettings(DEFAULT_SETTINGS)).not.toThrow();
  });
});

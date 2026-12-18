import { isLoadError, pageErrorKind, RELOAD_KEY, RELOAD_WINDOW_MS, shouldReload } from '../../src/utils/pageError';

describe('isLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x/sokeeable/assets/word-builder-abc.js',
    'error loading dynamically imported module: https://x/a.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /sokeeable/assets/a.css',
  ])('knows a file that could not be downloaded: %s', (message) => {
    expect(isLoadError(new Error(message))).toBe(true);
  });

  it('knows a ChunkLoadError by its name', () => {
    const error = new Error('x');
    error.name = 'ChunkLoadError';
    expect(isLoadError(error)).toBe(true);
  });

  it('treats anything else as a crash', () => {
    expect(isLoadError(new TypeError('x is undefined'))).toBe(false);
    expect(isLoadError('Failed to fetch dynamically imported module')).toBe(false);
    expect(pageErrorKind(new Error('boom'))).toBe('crash');
    expect(pageErrorKind(new Error('Importing a module script failed.'))).toBe('load');
  });
});

describe('shouldReload', () => {
  beforeEach(() => sessionStorage.clear());

  it('reloads once for a load error, then not again within the window', () => {
    expect(shouldReload('load', sessionStorage, 1_000_000)).toBe(true);
    expect(sessionStorage.getItem(RELOAD_KEY)).toBe('1000000');
    expect(shouldReload('load', sessionStorage, 1_000_000 + RELOAD_WINDOW_MS - 1)).toBe(false);
    expect(shouldReload('load', sessionStorage, 1_000_000 + RELOAD_WINDOW_MS)).toBe(true);
  });

  it('never reloads for a crash', () => {
    expect(shouldReload('crash', sessionStorage, 1)).toBe(false);
    expect(sessionStorage.getItem(RELOAD_KEY)).toBeNull();
  });

  it('ignores a broken saved value', () => {
    sessionStorage.setItem(RELOAD_KEY, 'nope');
    expect(shouldReload('load', sessionStorage, 5)).toBe(true);
  });

  it('does not reload when storage is unavailable', () => {
    const storage = { getItem: () => { throw new Error('blocked'); } } as unknown as Storage;
    expect(shouldReload('load', storage, 5)).toBe(false);
  });

  it('uses sessionStorage and the clock by default', () => {
    expect(shouldReload('load')).toBe(true);
    expect(shouldReload('load')).toBe(false);
  });
});

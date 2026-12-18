/** Every key the site keeps in sessionStorage starts with this. Games use their own `<id>:` prefix. */
export const STORAGE_PREFIX = 'sokeeable:';

/** The prefix from before the site was renamed from Lexiplay to Sokeeable. */
const OLD_PREFIX = 'lexiplay:';

/**
 * The site's key for `name` (e.g. "settings"). A value saved in this tab under the old name is moved to the new key
 * first, so a visitor who comes from an old link keeps their settings and unsent results.
 */
export const storageKey = (name: string, storage: Storage = sessionStorage): string => {
  const key = `${STORAGE_PREFIX}${name}`;
  try {
    const old = storage.getItem(`${OLD_PREFIX}${name}`);
    if (old !== null) {
      if (storage.getItem(key) === null) storage.setItem(key, old);
      storage.removeItem(`${OLD_PREFIX}${name}`);
    }
  } catch {
    // Storage can be blocked; the key is still right.
  }
  return key;
};

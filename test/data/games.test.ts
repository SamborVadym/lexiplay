import { GAMES } from '../../src/data/games';
import { en } from '../../src/locales/en';
import { uk } from '../../src/locales/uk';
import { ACCENT_CLASSES } from '../../src/utils/games';

describe('the game registry', () => {
  it('has unique ids and https links', () => {
    expect(new Set(GAMES.map(({ id }) => id)).size).toBe(GAMES.length);
    GAMES.forEach(({ url }) => expect(url).toMatch(/^https:\/\//));
  });

  it('starts with Word Builder, then Typing Speed Test', () => {
    expect(GAMES.map(({ id }) => id)).toEqual(['word-builder', 'typing-speed-test']);
  });

  it.each(GAMES)('has texts in every language and an accent for $id', ({ id, accent }) => {
    [en, uk].forEach((catalog) => {
      expect(catalog).toHaveProperty([`game.${id}.title`]);
      expect(catalog).toHaveProperty([`game.${id}.description`]);
    });
    expect(ACCENT_CLASSES).toHaveProperty([accent]);
  });
});

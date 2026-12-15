import { en } from '../../../../src/games/word-builder/locales/en';
import { uk } from '../../../../src/games/word-builder/locales/uk';
import type { Message } from '../../../../src/games/word-builder/types/i18n';

const catalogs: Record<string, Record<string, Message>> = { uk };
const placeholders = (message: Message): string[] => {
  const texts = typeof message === 'string' ? [message] : Object.values(message);
  return [...new Set(texts.flatMap((text) => text.match(/\{\w+\}/g) ?? []))].sort();
};

describe.each(Object.entries(catalogs))('the %s messages', (_name, catalog) => {
  it('have exactly the keys of the English ones', () => {
    expect(Object.keys(catalog).sort()).toEqual(Object.keys(en).sort());
  });

  it('use the same placeholders as the English ones', () => {
    const differing = Object.entries(en).filter(([key, message]) => placeholders(message).join() !== placeholders(catalog[key] as Message).join());
    expect(differing.map(([key]) => key)).toEqual([]);
  });

  it('are never empty', () => {
    const empty = Object.entries(catalog).filter(([, message]) =>
      (typeof message === 'string' ? [message] : Object.values(message)).some((text) => text.trim() === ''),
    );
    expect(empty.map(([key]) => key)).toEqual([]);
  });
});

describe('the Ukrainian plurals', () => {
  it('have a form for one, few and many wherever English has plural forms', () => {
    const plural = Object.entries(en).filter(([, message]) => typeof message !== 'string');
    const incomplete = plural.filter(([key]) => {
      const message = uk[key as keyof typeof uk];
      return typeof message === 'string' || !message.one || !message.few || !message.many;
    });
    expect(incomplete.map(([key]) => key)).toEqual([]);
  });
});

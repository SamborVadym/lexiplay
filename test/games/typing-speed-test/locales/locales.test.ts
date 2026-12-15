import { en } from '../../../../src/games/typing-speed-test/locales/en';
import { uk } from '../../../../src/games/typing-speed-test/locales/uk';
import type { Message } from '../../../../src/games/typing-speed-test/types/i18n';

const english: Record<string, Message> = en;
const ukrainian: Record<string, Message> = uk;
const texts = (message: Message): string[] => (typeof message === 'string' ? [message] : Object.values(message));
const placeholders = (message: Message): string[] => [...new Set(texts(message).flatMap((text) => text.match(/\{\w+\}/g) ?? []))].sort();

describe('the Ukrainian messages', () => {
  it('have exactly the keys of the English ones', () => {
    expect(Object.keys(ukrainian).sort()).toEqual(Object.keys(english).sort());
  });

  it('use the same placeholders as the English ones', () => {
    const differing = Object.entries(english).filter(([key, message]) => placeholders(message).join() !== placeholders(ukrainian[key] as Message).join());
    expect(differing.map(([key]) => key)).toEqual([]);
  });

  it('are never empty and have one, few and many forms wherever English has plural forms', () => {
    expect(Object.values(ukrainian).filter((message) => texts(message).some((text) => text.trim() === ''))).toEqual([]);
    const incomplete = Object.entries(english).filter(([key, message]) => {
      const translated = ukrainian[key] as Message;
      return typeof message !== 'string' && (typeof translated === 'string' || !translated.one || !translated.few || !translated.many);
    });
    expect(incomplete.map(([key]) => key)).toEqual([]);
  });
});

import { en } from '../../src/locales/en';
import { uk } from '../../src/locales/uk';

const placeholders = (text: string): string[] => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
const english: Record<string, string> = en;
const ukrainian: Record<string, string> = uk;

describe('the Ukrainian messages', () => {
  it('have exactly the keys of the English ones', () => {
    expect(Object.keys(ukrainian).sort()).toEqual(Object.keys(english).sort());
  });

  it('use the same placeholders as the English ones', () => {
    const differing = Object.entries(english).filter(
      ([key, text]) => placeholders(text).join() !== placeholders(ukrainian[key] ?? '').join(),
    );
    expect(differing.map(([key]) => key)).toEqual([]);
  });

  it('are never empty', () => {
    expect(Object.values(ukrainian).filter((text) => text.trim() === '')).toEqual([]);
  });
});

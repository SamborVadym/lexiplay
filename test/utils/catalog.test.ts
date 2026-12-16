import { createCatalog } from '../../src/utils/catalog';

const en = { hello: 'Hello {name}', items: { one: '{count} item', other: '{count} items' }, plain: { other: 'Plain' } } as const;
const uk = { hello: 'Привіт, {name}', items: { one: '{count} штука', few: '{count} штуки', other: '{count} штук' }, plain: { other: 'Просто' } } as const;

describe('createCatalog', () => {
  const { translate, translator, defaultTranslate } = createCatalog<keyof typeof en>({ en, uk });

  it('fills placeholders and keeps unknown ones', () => {
    expect(translate('en', 'hello', { name: 'Ann' })).toBe('Hello Ann');
    expect(translator('uk')('hello', { name: 'Ann' })).toBe('Привіт, Ann');
    expect(translate('en', 'hello')).toBe('Hello {name}');
  });

  it('takes the plural form of the language from count', () => {
    expect(translate('en', 'items', { count: 1 })).toBe('1 item');
    expect(translate('en', 'items', { count: 3 })).toBe('3 items');
    expect(translate('uk', 'items', { count: 3 })).toBe('3 штуки');
    expect(translate('uk', 'items', { count: 5 })).toBe('5 штук');
    expect(translate('en', 'plain')).toBe('Plain');
  });

  it('has an English default translator', () => {
    expect(defaultTranslate('hello', { name: 'Bo' })).toBe('Hello Bo');
  });
});

import { transliterateUkrainian } from '../../src/utils/transliterate';

describe('transliterateUkrainian', () => {
  it.each([
    ['Вадим Самбор', 'Vadym Sambor'],
    ['Олена', 'Olena'],
    ['Юлія', 'Yuliia'],
    ['Яна Яковенко', 'Yana Yakovenko'],
    ['Євген', 'Yevhen'],
    ['Їжакевич', 'Yizhakevych'],
    ['Йосип', 'Yosyp'],
    ['Андрій', 'Andrii'],
    ['Григорій', 'Hryhorii'],
    ['Ґалаґан', 'Galagan'],
    ['Щербак', 'Shcherbak'],
    ['Згурський', 'Zghurskyi'],
    ['Розгон', 'Rozghon'],
    ['Мар’яна', 'Mariana'],
    ["В'ячеслав", 'Viacheslav'],
    ['Хмельницький', 'Khmelnytskyi'],
    ['Анна-Марія', 'Anna-Mariia'],
    ['Цюпа Чуйко Жук Фесюк', 'Tsiupa Chuiko Zhuk Fesiuk'],
    ['Біла Церква', 'Bila Tserkva'],
    ['ЮЛІЯ', 'YULIIA'],
  ])('%s → %s', (ukrainian, latin) => {
    expect(transliterateUkrainian(ukrainian)).toBe(latin);
  });

  it('keeps Latin letters, the apostrophe in a Latin name, and characters it does not know', () => {
    expect(transliterateUkrainian("O'Neil")).toBe("O'Neil");
    expect(transliterateUkrainian('Vadym')).toBe('Vadym');
    expect(transliterateUkrainian('Ёлка 7')).toBe('Ёlka 7');
    expect(transliterateUkrainian('')).toBe('');
  });
});

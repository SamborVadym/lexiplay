/**
 * Ukrainian to Latin letters by the official national transliteration (Cabinet of Ministers resolution No. 55, 2010),
 * the one used in Ukrainian passports: "Вадим Самбор" → "Vadym Sambor", "Юлія" → "Yuliia", "Згурський" → "Zghurskyi".
 * Є, Ї, Й, Ю, Я have their own form at the start of a word; the soft sign and the apostrophe are dropped.
 * Latin letters and other characters are kept as they are, so a caller can still check the result.
 */

const LETTERS: Readonly<Record<string, string>> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
};

/** At the start of a word these letters are written differently. */
const WORD_START: Readonly<Record<string, string>> = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };

const APOSTROPHES = new Set(["'", '’', 'ʼ', '`']);

const isUkrainianLetter = (char: string | undefined): boolean => char !== undefined && char.toLowerCase() in LETTERS;

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const transliterateUkrainian = (text: string): string => {
  const chars = [...text];
  return chars
    .map((char, index) => {
      const previous = chars[index - 1];
      // The apostrophe inside a Ukrainian word ("Мар’яна") is dropped; in "O'Neil" it stays.
      if (APOSTROPHES.has(char)) return isUkrainianLetter(previous) ? '' : char;
      const lower = char.toLowerCase();
      if (!(lower in LETTERS)) return char;
      const wordStart = !isUkrainianLetter(previous) && !APOSTROPHES.has(previous ?? '');
      // "зг" is written "zgh", so it isn't read as "zh".
      const latin =
        lower === 'г' && previous?.toLowerCase() === 'з' ? 'gh' : ((wordStart && WORD_START[lower]) || LETTERS[lower]) ?? '';
      if (char === lower) return latin;
      // In a word written in capitals ("ЮЛІЯ") every Latin letter is a capital too ("YULIIA").
      const isCapital = (other: string | undefined) => other !== undefined && other !== other.toLowerCase();
      const allCaps = isCapital(chars[index + 1]) || isCapital(previous);
      return allCaps ? latin.toUpperCase() : capitalize(latin);
    })
    .join('');
};

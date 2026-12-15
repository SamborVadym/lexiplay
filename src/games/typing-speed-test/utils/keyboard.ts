import type { HeatLevel, KeyHeat } from '../types/keyboard';

/** A US QWERTY keyboard, by rows, without the shift layer. */
export const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  [...'1234567890-='],
  [...'qwertyuiop[]'],
  [...'asdfghjkl;\''],
  [...'zxcvbnm,./'],
  [' '],
];

/** Characters typed with Shift, mapped to the key that types them. */
const SHIFTED: Readonly<Record<string, string>> = {
  '!': '1', '@': '2', '#': '3', $: '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0',
  _: '-', '+': '=', '{': '[', '}': ']', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/',
};

/** The keyboard key that types a character, or null if it is not on the keyboard. */
export const keyForChar = (char: string): string | null => {
  const lower = char.toLowerCase();
  const key = SHIFTED[lower] ?? lower;

  return KEYBOARD_ROWS.some((row) => row.includes(key)) ? key : null;
};

export const heatLevel = (count: number, max: number): HeatLevel =>
  count === 0 || max === 0 ? 0 : (Math.min(3, Math.ceil((count / max) * 3)) as HeatLevel);

/** Every key of the keyboard with how often it was missed, by rows. */
export const buildKeyHeat = (text: string, errorIndexes: readonly number[]): KeyHeat[][] => {
  const counts = new Map<string, number>();

  for (const index of errorIndexes) {
    const key = keyForChar(text[index] ?? '');

    if (key !== null) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const max = Math.max(0, ...counts.values());

  return KEYBOARD_ROWS.map((row) =>
    row.map((key) => {
      const count = counts.get(key) ?? 0;
      return { key, count, level: heatLevel(count, max) };
    }),
  );
};

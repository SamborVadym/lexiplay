import { buildKeyHeat, heatLevel, KEYBOARD_ROWS, keyForChar } from '../../../../src/games/typing-speed-test/utils/keyboard';

const heatOf = (rows: ReturnType<typeof buildKeyHeat>, key: string) =>
  rows.flat().find((item) => item.key === key);

describe('keyForChar', () => {
  it('maps letters, shifted symbols and space to their key', () => {
    expect(keyForChar('E')).toBe('e');
    expect(keyForChar('?')).toBe('/');
    expect(keyForChar('"')).toBe("'");
    expect(keyForChar(' ')).toBe(' ');
  });

  it('returns null for characters that are not on the keyboard', () => {
    expect(keyForChar('é')).toBeNull();
    expect(keyForChar('')).toBeNull();
  });
});

describe('heatLevel', () => {
  it('scales counts to 0–3 against the most missed key', () => {
    expect(heatLevel(0, 5)).toBe(0);
    expect(heatLevel(1, 0)).toBe(0);
    expect(heatLevel(1, 6)).toBe(1);
    expect(heatLevel(3, 6)).toBe(2);
    expect(heatLevel(6, 6)).toBe(3);
  });
});

describe('buildKeyHeat', () => {
  it('returns every key with its count and level', () => {
    // "Hi? hi" — mistakes at H, ?, h, i
    const rows = buildKeyHeat('Hi? hi', [0, 2, 4, 5, 99]);

    expect(rows.map((row) => row.map(({ key }) => key))).toEqual(KEYBOARD_ROWS);
    expect(heatOf(rows, 'h')).toEqual({ key: 'h', count: 2, level: 3 });
    expect(heatOf(rows, '/')).toEqual({ key: '/', count: 1, level: 2 });
    expect(heatOf(rows, 'q')).toEqual({ key: 'q', count: 0, level: 0 });
  });

  it('is all zero without mistakes', () => {
    expect(buildKeyHeat('abc', []).flat().every(({ level }) => level === 0)).toBe(true);
  });
});

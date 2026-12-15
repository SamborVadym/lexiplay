import { canBuild, countLetters, keepPicked, sanitizeInput, tapTile, usedTiles } from '../../../../src/games/word-builder/utils/letters';

describe('countLetters', () => {
  it('counts each letter', () => {
    expect(countLetters('hello')).toEqual({ h: 1, e: 1, l: 2, o: 1 });
  });
});

describe('canBuild', () => {
  it('allows words made from the available letters', () => {
    expect(canBuild('tea', 'teacher')).toBe(true);
  });
  it('rejects letters that are not available', () => {
    expect(canBuild('tax', 'teacher')).toBe(false);
  });
  it('rejects a letter used more often than it occurs', () => {
    expect(canBuild('tee', 'teacher')).toBe(true);
    expect(canBuild('teet', 'teacher')).toBe(false);
  });
});

describe('usedTiles', () => {
  it('marks tiles used by the input, left to right', () => {
    expect(usedTiles('seed', 'es')).toEqual([true, true, false, false]);
  });
  it('marks repeated letters one tile at a time', () => {
    expect(usedTiles('seed', 'e')).toEqual([false, true, false, false]);
  });
  it('ignores letters that are not in the source', () => {
    expect(usedTiles('ab', 'z')).toEqual([false, false]);
  });
});

describe('usedTiles with tapped tiles', () => {
  it('marks the tapped tile, not the first one with that letter', () => {
    expect(usedTiles('seed', 'e', [2])).toEqual([false, false, true, false]);
  });
  it('fills the rest of the input left to right', () => {
    expect(usedTiles('seed', 'ee', [2])).toEqual([false, true, true, false]);
  });
  it('ignores a tapped tile whose letter is no longer in the input', () => {
    expect(usedTiles('seed', '', [2])).toEqual([false, false, false, false]);
    expect(usedTiles('seed', 'e', [2, 2, 9])).toEqual([false, false, true, false]);
  });
});

describe('tapTile', () => {
  it('adds the letter of a free tile and remembers the tile', () => {
    expect(tapTile('seed', 's', [0], 2)).toEqual({ input: 'se', picked: [0, 2] });
  });
  it('does nothing for a used tile or an index out of range', () => {
    expect(tapTile('seed', 's', [0], 0)).toBeNull();
    expect(tapTile('seed', 'e', [], 1)).toBeNull();
    expect(tapTile('seed', '', [], 7)).toBeNull();
  });
});

describe('keepPicked', () => {
  it('drops tapped tiles the input no longer uses, the latest first', () => {
    expect(keepPicked('seed', 'e', [1, 2])).toEqual([1]);
    expect(keepPicked('seed', 'se', [0, 2])).toEqual([0, 2]);
    expect(keepPicked('seed', '', [0])).toEqual([]);
  });
});

describe('sanitizeInput', () => {
  it('lowercases and strips everything but a-z', () => {
    expect(sanitizeInput('He11o, Wörld!')).toBe('heowrld');
  });
});

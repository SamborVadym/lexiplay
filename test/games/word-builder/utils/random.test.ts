import { pickRandom } from '../../../../src/games/word-builder/utils/random';

describe('pickRandom', () => {
  it('picks by the random value', () => {
    expect(pickRandom(['a', 'b', 'c'], () => 0)).toBe('a');
    expect(pickRandom(['a', 'b', 'c'], () => 0.5)).toBe('b');
  });
  it('never goes past the end', () => {
    expect(pickRandom(['a', 'b'], () => 1)).toBe('b');
  });
  it('uses Math.random by default', () => {
    expect(['a', 'b']).toContain(pickRandom(['a', 'b']));
  });
  it('throws on an empty list', () => {
    expect(() => pickRandom([])).toThrow('empty list');
  });
});

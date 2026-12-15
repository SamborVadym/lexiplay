import {
  addIndexes,
  applyInput,
  commonPrefixLength,
  countCorrectChars,
  getCharState,
  initialTypingState,
} from '../../../../src/games/typing-speed-test/utils/typing';

describe('typing', () => {
  it('finds the common prefix', () => {
    expect(commonPrefixLength('abc', 'abx')).toBe(2);
    expect(commonPrefixLength('ab', 'abcd')).toBe(2);
    expect(commonPrefixLength('', 'a')).toBe(0);
  });

  it('counts keystrokes and mistakes, keeping them after backspace', () => {
    const target = 'cat';
    let state = applyInput(initialTypingState, target, 'c');
    state = applyInput(state, target, 'cx');
    expect(state).toEqual({ typed: 'cx', keystrokes: 2, mistakes: 1, hasError: false, errorIndexes: [1] });

    state = applyInput(state, target, 'c');
    expect(state).toEqual({ typed: 'c', keystrokes: 2, mistakes: 1, hasError: false, errorIndexes: [1] });

    state = applyInput(state, target, 'cat');
    expect(state).toEqual({ typed: 'cat', keystrokes: 4, mistakes: 1, hasError: false, errorIndexes: [1] });
  });

  it('never goes past the end of the text', () => {
    expect(applyInput(initialTypingState, 'ab', 'abcd').typed).toBe('ab');
  });

  it('counts a replaced middle as new keystrokes', () => {
    const state = applyInput({ typed: 'abc', keystrokes: 3, mistakes: 0, hasError: false, errorIndexes: [] }, 'abc', 'axc');
    expect(state).toEqual({ typed: 'axc', keystrokes: 5, mistakes: 1, hasError: false, errorIndexes: [1] });
  });

  it('with stop on error, refuses a wrong letter but counts it', () => {
    const target = 'cat';
    let state = applyInput(initialTypingState, target, 'c', true);
    state = applyInput(state, target, 'cx', true);
    expect(state).toEqual({ typed: 'c', keystrokes: 2, mistakes: 1, hasError: true, errorIndexes: [1] });

    state = applyInput(state, target, 'ca', true);
    expect(state).toEqual({ typed: 'ca', keystrokes: 3, mistakes: 1, hasError: false, errorIndexes: [1] });

    // A fast burst keeps the right keys after a wrong one.
    state = applyInput(initialTypingState, target, 'cxa', true);
    expect(state).toEqual({ typed: 'ca', keystrokes: 3, mistakes: 1, hasError: false, errorIndexes: [1] });

    state = applyInput(initialTypingState, target, 'cxy', true);
    expect(state).toEqual({ typed: 'c', keystrokes: 3, mistakes: 2, hasError: true, errorIndexes: [1] });

    // Keys past the end of the text are ignored.
    state = applyInput(initialTypingState, target, 'catx', true);
    expect(state).toEqual({ typed: 'cat', keystrokes: 4, mistakes: 0, hasError: false, errorIndexes: [] });
  });

  it('shows the caret letter as wrong after a refused key', () => {
    expect(getCharState('abc', 'a', 1, true)).toBe('incorrect');
    expect(getCharState('abc', 'a', 2, true)).toBe('pending');
  });

  it('marks fixed mistakes as corrected', () => {
    const errors = new Set([1]);
    expect(getCharState('abc', 'ab', 1, false, errors)).toBe('corrected');
    expect(getCharState('abc', 'ab', 0, false, errors)).toBe('correct');
    expect(getCharState('abc', 'ax', 1, false, errors)).toBe('incorrect');
  });

  it('keeps error positions sorted and unique', () => {
    expect(addIndexes([1, 5], [3, 5])).toEqual([1, 3, 5]);
    expect(addIndexes([2], [])).toEqual([2]);
  });

  it('gives each character a state', () => {
    expect(getCharState('abc', 'ax', 0)).toBe('correct');
    expect(getCharState('abc', 'ax', 1)).toBe('incorrect');
    expect(getCharState('abc', 'ax', 2)).toBe('pending');
    expect(countCorrectChars('abc', 'axc')).toBe(2);
  });
});

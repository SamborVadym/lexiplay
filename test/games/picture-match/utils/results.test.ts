import { praiseKey, wrongHint } from '../../../../src/games/picture-match/utils/results';

describe('the praise under the stars', () => {
  it('is kind for every round, and more for more stars', () => {
    expect(praiseKey(10, 10)).toBe('results.perfect');
    expect(praiseKey(6, 10)).toBe('results.good');
    expect(praiseKey(5, 10)).toBe('results.practice');
  });
});

describe('the hint after a wrong word', () => {
  it('names the word, changes its wording by picture, and points to the last word', () => {
    expect(wrongHint(0, [])).toBeNull();
    expect(wrongHint(0, ['dog'])).toEqual(['round.wrong.0', { word: 'dog' }]);
    expect(wrongHint(5, ['dog'])).toEqual(['round.wrong.1', { word: 'dog' }]);
    expect(wrongHint(5, ['dog', 'cow'])).toEqual(['round.lastWord', {}]);
  });
});

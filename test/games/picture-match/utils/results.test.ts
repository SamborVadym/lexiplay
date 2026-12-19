import { praiseKey } from '../../../../src/games/picture-match/utils/results';

describe('the praise under the stars', () => {
  it('is kind for every round, and more for more stars', () => {
    expect(praiseKey(10, 10)).toBe('results.perfect');
    expect(praiseKey(6, 10)).toBe('results.good');
    expect(praiseKey(5, 10)).toBe('results.practice');
  });
});


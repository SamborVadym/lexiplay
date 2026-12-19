import { boardLevelFor } from '../../../../src/games/memory-match/utils/levels';

describe('boardLevelFor', () => {
  it('gives short words to beginners and long ones to advanced players', () => {
    expect(boardLevelFor('beginner')).toBe('easy');
    expect(boardLevelFor('intermediate')).toBe('medium');
    expect(boardLevelFor('advanced')).toBe('hard');
  });
});

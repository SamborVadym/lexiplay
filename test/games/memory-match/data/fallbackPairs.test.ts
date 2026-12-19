import { FALLBACK_PAIRS } from '../../../../src/games/memory-match/data/fallbackPairs';
import { PAIRS } from '../../../../src/games/memory-match/utils/board';

describe('the bundled pairs', () => {
  it('are enough for a board, every word and every translation different', () => {
    expect(FALLBACK_PAIRS.length).toBeGreaterThanOrEqual(PAIRS * 2);
    expect(new Set(FALLBACK_PAIRS.map(({ en }) => en)).size).toBe(FALLBACK_PAIRS.length);
    expect(new Set(FALLBACK_PAIRS.map(({ uk }) => uk)).size).toBe(FALLBACK_PAIRS.length);
  });
});

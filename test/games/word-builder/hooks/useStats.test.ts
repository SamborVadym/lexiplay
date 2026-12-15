import { renderHook } from '@testing-library/react';
import { useStats } from '../../../../src/games/word-builder/hooks/useStats';

describe('useStats', () => {
  it('reads the stats and adds a finished round once', () => {
    sessionStorage.setItem('word-builder:stats', JSON.stringify({ games: 1, totalWords: 4, best: 4 }));
    const { result, rerender } = renderHook((props) => useStats(props), { initialProps: { finished: false, score: 0 } });
    expect(result.current).toEqual({ games: 1, totalWords: 4, best: 4 });
    rerender({ finished: true, score: 6 });
    expect(result.current).toEqual({ games: 2, totalWords: 10, best: 6 });
    rerender({ finished: true, score: 7 }); // still the same round
    expect(result.current.games).toBe(2);
    rerender({ finished: false, score: 0 });
    rerender({ finished: true, score: 2 });
    expect(result.current).toEqual({ games: 3, totalWords: 12, best: 6 });
  });
});

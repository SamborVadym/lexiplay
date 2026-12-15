import { act, renderHook } from '@testing-library/react';
import { useDailyStreak } from '../../../../src/games/word-builder/hooks/useDailyStreak';

describe('useDailyStreak', () => {
  it('counts a finished daily round once, and ignores random rounds', () => {
    sessionStorage.setItem('word-builder:daily', JSON.stringify({ lastDate: '2026-12-13', streak: 2 }));
    const now = () => new Date(2026, 11, 14, 10);
    const { result, rerender } = renderHook((props) => useDailyStreak({ ...props, now }), {
      initialProps: { finished: false, dailyDate: null as string | null },
    });
    expect(result.current).toMatchObject({ streak: 2, playedToday: false });
    rerender({ finished: true, dailyDate: null });
    expect(result.current).toMatchObject({ streak: 2, playedToday: false });
    rerender({ finished: false, dailyDate: '2026-12-14' });
    rerender({ finished: true, dailyDate: '2026-12-14' });
    expect(result.current).toMatchObject({ streak: 3, playedToday: true });
    rerender({ finished: false, dailyDate: null });
    rerender({ finished: true, dailyDate: '2026-12-14' });
    expect(result.current).toMatchObject({ streak: 3, playedToday: true });
  });

  it('credits the day the round was started on, even when it ends after midnight', () => {
    sessionStorage.setItem('word-builder:daily', JSON.stringify({ lastDate: '2026-12-13', streak: 2 }));
    const now = () => new Date(2026, 11, 15, 0, 1); // the round was started on the 14th
    const { result, rerender } = renderHook((props) => useDailyStreak({ ...props, now }), {
      initialProps: { finished: false, dailyDate: '2026-12-14' as string | null },
    });
    rerender({ finished: true, dailyDate: '2026-12-14' });
    expect(JSON.parse(sessionStorage.getItem('word-builder:daily') as string)).toMatchObject({ lastDate: '2026-12-14', streak: 3 });
    // Today (the 15th) has not been played yet: the streak is alive, but today is not done.
    expect(result.current).toMatchObject({ streak: 3, playedToday: false });
  });

  it('moves to the new day when midnight passes while the page is open', () => {
    jest.useFakeTimers();
    let current = new Date(2026, 11, 14, 23, 59, 30);
    sessionStorage.setItem('word-builder:daily', JSON.stringify({ lastDate: '2026-12-14', streak: 4 }));
    const { result } = renderHook(() => useDailyStreak({ finished: false, dailyDate: null, now: () => current }));
    expect(result.current).toMatchObject({ streak: 4, playedToday: true });
    current = new Date(2026, 11, 15, 0, 0, 1);
    act(() => jest.advanceTimersByTime(31_000));
    expect(result.current).toMatchObject({ streak: 4, playedToday: false });
    jest.useRealTimers();
  });

  it('uses the real date by default', () => {
    const { result } = renderHook(() => useDailyStreak({ finished: false, dailyDate: null }));
    expect(result.current).toMatchObject({ streak: 0, playedToday: false });
  });
});

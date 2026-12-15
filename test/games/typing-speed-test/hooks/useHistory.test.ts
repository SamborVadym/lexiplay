import { act, renderHook } from '@testing-library/react';
import { useHistory } from '../../../../src/games/typing-speed-test/hooks/useHistory';
import { HISTORY_KEY } from '../../../../src/games/typing-speed-test/utils/history';
import { makeResult } from '../test-utils/fixtures';

describe('useHistory', () => {
  it('records results and tracks the best one', () => {
    const { result } = renderHook(() => useHistory());
    expect(result.current.history).toEqual([]);
    expect(result.current.best).toBeNull();

    act(() => result.current.record(makeResult({ wpm: 40 })));
    act(() => result.current.record(makeResult({ wpm: 60 })));

    expect(result.current.history.map(({ wpm }) => wpm)).toEqual([60, 40]);
    expect(result.current.best?.wpm).toBe(60);
    expect(result.current.isNewBest).toBe(true);
    expect(JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? '[]')).toHaveLength(2);
  });
});

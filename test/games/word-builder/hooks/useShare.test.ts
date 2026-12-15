import { act, renderHook } from '@testing-library/react';
import { useShare } from '../../../../src/games/word-builder/hooks/useShare';

describe('useShare', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows "copied" for a moment, then goes quiet', async () => {
    const share = jest.fn(() => Promise.resolve('copied' as const));
    const { result } = renderHook(() => useShare(share));
    expect(result.current.status).toBe('idle');
    await act(() => result.current.run());
    expect(share).toHaveBeenCalled();
    expect(result.current.status).toBe('copied');
    act(() => jest.advanceTimersByTime(2500));
    expect(result.current.status).toBe('idle');
  });

  it('runs an action given for one run, and does nothing without any', async () => {
    const { result } = renderHook(() => useShare());
    await act(() => result.current.run());
    expect(result.current.status).toBe('idle');
    await act(() => result.current.run(() => Promise.resolve('blocked')));
    expect(result.current.status).toBe('blocked');
  });

  it('shows that an image was saved', async () => {
    const { result } = renderHook(() => useShare(() => Promise.resolve('downloaded')));
    await act(() => result.current.run());
    expect(result.current.status).toBe('downloaded');
  });

  it('shows a failure the same way', async () => {
    const { result } = renderHook(() => useShare(() => Promise.resolve('failed')));
    await act(() => result.current.run());
    expect(result.current.status).toBe('failed');
  });

  it('says nothing after the share sheet was used or closed', async () => {
    let outcome: 'shared' | 'cancelled' = 'shared';
    const { result } = renderHook(() => useShare(() => Promise.resolve(outcome)));
    await act(() => result.current.run());
    expect(result.current.status).toBe('idle');
    outcome = 'cancelled';
    await act(() => result.current.run());
    expect(result.current.status).toBe('idle');
  });

  it('restarts the timer when pressed again, and stops it on unmount', async () => {
    const { result, unmount } = renderHook(() => useShare(() => Promise.resolve('copied')));
    await act(() => result.current.run());
    act(() => jest.advanceTimersByTime(2000));
    await act(() => result.current.run());
    act(() => jest.advanceTimersByTime(2000));
    expect(result.current.status).toBe('copied');
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});

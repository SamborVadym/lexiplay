import { act, renderHook } from '@testing-library/react';
import { useToday } from '../../../../src/games/word-builder/hooks/useToday';

describe('useToday', () => {
  afterEach(() => jest.useRealTimers());

  it('is the local date, and uses the real clock by default', () => {
    const { result } = renderHook(() => useToday(() => new Date(2026, 0, 5, 12)));
    expect(result.current).toBe('2026-01-05');
    expect(renderHook(() => useToday()).result.current).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('changes at midnight and keeps ticking every day', () => {
    jest.useFakeTimers();
    let current = new Date(2026, 0, 5, 23, 59, 59);
    const { result } = renderHook(() => useToday(() => current));
    current = new Date(2026, 0, 6, 0, 0, 1);
    act(() => jest.advanceTimersByTime(2_000));
    expect(result.current).toBe('2026-01-06');
    current = new Date(2026, 0, 7, 0, 0, 1);
    act(() => jest.advanceTimersByTime(24 * 3600_000));
    expect(result.current).toBe('2026-01-07');
  });

  it('refreshes when the tab becomes visible again, and not while hidden', () => {
    let current = new Date(2026, 0, 5, 9);
    const { result } = renderHook(() => useToday(() => current));
    current = new Date(2026, 0, 8, 9); // the computer slept for days
    const visibility = jest.spyOn(document, 'visibilityState', 'get');
    visibility.mockReturnValue('hidden');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(result.current).toBe('2026-01-05');
    visibility.mockReturnValue('visible');
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(result.current).toBe('2026-01-08');
    visibility.mockRestore();
  });

  it('stops listening when unmounted', () => {
    const remove = jest.spyOn(document, 'removeEventListener');
    renderHook(() => useToday()).unmount();
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    remove.mockRestore();
  });
});

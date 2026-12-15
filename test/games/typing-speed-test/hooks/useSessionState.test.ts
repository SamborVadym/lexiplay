import { act, renderHook } from '@testing-library/react';
import { useSessionState } from '../../../../src/games/typing-speed-test/hooks/useSessionState';

const isNumber = (value: unknown): value is number => typeof value === 'number';

describe('useSessionState', () => {
  it('loads, updates and saves to sessionStorage', () => {
    sessionStorage.setItem('count', '3');
    const { result } = renderHook(() => useSessionState('count', isNumber, 0));

    expect(result.current[0]).toBe(3);
    act(() => result.current[1](4));
    expect(result.current[0]).toBe(4);
    expect(sessionStorage.getItem('count')).toBe('4');
  });
});

describe('useSessionState with blocked storage', () => {
  it('mounts with the fallback instead of throwing', () => {
    const spy = jest.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const { result } = renderHook(() => useSessionState('count', (v): v is number => typeof v === 'number', 5));

    expect(result.current[0]).toBe(5);
    act(() => result.current[1](6));
    expect(result.current[0]).toBe(6);
    spy.mockRestore();
  });
});

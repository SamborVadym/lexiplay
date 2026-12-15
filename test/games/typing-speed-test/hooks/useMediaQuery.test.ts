import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from '../../../../src/games/typing-speed-test/hooks/useMediaQuery';

const mockMatchMedia = (matches: boolean) => {
  const listeners = new Set<() => void>();
  const list = {
    matches,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  window.matchMedia = jest.fn().mockImplementation(() => list);

  return {
    set: (value: boolean) => {
      list.matches = value;
      listeners.forEach((listener) => listener());
    },
    listeners,
  };
};

describe('useMediaQuery', () => {
  const original = window.matchMedia;

  afterEach(() => {
    window.matchMedia = original;
  });

  it('follows the query and stops listening on unmount', () => {
    const media = mockMatchMedia(false);
    const { result, unmount } = renderHook(() => useMediaQuery('(pointer: coarse)'));
    expect(result.current).toBe(false);

    act(() => media.set(true));
    expect(result.current).toBe(true);

    unmount();
    expect(media.listeners.size).toBe(0);
  });

  it('is false where matchMedia is missing', () => {
    // @ts-expect-error jsdom has no matchMedia; that is the case under test
    delete window.matchMedia;
    const { result } = renderHook(() => useMediaQuery('(pointer: coarse)'));

    expect(result.current).toBe(false);
  });
});

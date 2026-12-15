import { act, renderHook } from '@testing-library/react';
import { useAppearance } from '../../../../src/games/typing-speed-test/hooks/useAppearance';
import { APPEARANCE_KEY } from '../../../../src/games/typing-speed-test/utils/appearance';

describe('useAppearance', () => {
  it('starts with medium text', () => {
    const { result } = renderHook(() => useAppearance());

    expect(result.current.appearance).toEqual({ textSize: 'medium' });
    expect(result.current.textStyle.lineHeightPx).toBe(48);
  });

  it('keeps the text size in sessionStorage', () => {
    const { result } = renderHook(() => useAppearance());

    act(() => result.current.selectTextSize('large'));
    expect(result.current.textStyle.lineHeightPx).toBe(56);
    expect(JSON.parse(sessionStorage.getItem(APPEARANCE_KEY) ?? '')).toEqual({ textSize: 'large' });
  });
});

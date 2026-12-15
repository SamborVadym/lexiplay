import { act, renderHook } from '@testing-library/react';
import { useSavedWords, useSavedWordsStore } from '../../../../src/games/word-builder/hooks/useSavedWords';

describe('useSavedWordsStore', () => {
  beforeEach(() => sessionStorage.clear());

  it('saves, unsaves and removes words, and keeps them in the tab', () => {
    const { result } = renderHook(() => useSavedWordsStore());
    expect(result.current.words).toEqual([]);

    act(() => result.current.toggle('tea'));
    act(() => result.current.toggle('ear'));
    expect(result.current.words).toEqual(['ear', 'tea']);
    expect(result.current.isSaved('tea')).toBe(true);
    expect(result.current.isSaved('zzz')).toBe(false);
    expect(JSON.parse(sessionStorage.getItem('word-builder:saved-words') as string)).toEqual(['ear', 'tea']);

    act(() => result.current.toggle('tea'));
    expect(result.current.words).toEqual(['ear']);
    act(() => result.current.remove('ear'));
    expect(result.current.words).toEqual([]);
  });

  it('starts from what is already saved', () => {
    sessionStorage.setItem('word-builder:saved-words', '["tea"]');
    const { result } = renderHook(() => useSavedWordsStore());
    expect(result.current.words).toEqual(['tea']);
  });
});

describe('useSavedWords without a provider', () => {
  it('is an empty list that ignores changes', () => {
    const { result } = renderHook(() => useSavedWords());
    expect(result.current.words).toEqual([]);
    expect(result.current.isSaved('tea')).toBe(false);
    expect(() => {
      result.current.toggle('tea');
      result.current.remove('tea');
    }).not.toThrow();
  });
});

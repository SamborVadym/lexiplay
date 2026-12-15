import { act, renderHook, waitFor } from '@testing-library/react';
import { useRoundsStore } from '../../../../src/games/word-builder/store/roundsStore';
import type { ReactNode } from 'react';
import { LearnerContext } from '../../../../src/games/word-builder/hooks/useLearner';
import { useTranslationNote } from '../../../../src/games/word-builder/hooks/useTranslationNote';
import type { EnglishLevel } from '../../../../src/games/word-builder/types/learner';

const wrap = (level: EnglishLevel) => ({ children }: { children: ReactNode }) => (
  <LearnerContext value={level}>{children}</LearnerContext>
);
const translate = (word: string): Promise<string | null> => Promise.resolve(word === 'tea' ? 'чай' : null);

describe('useTranslationNote', () => {
  afterEach(() => jest.useRealTimers());

  it('shows the translation of the newest word at a low level, then hides it', async () => {
    jest.useFakeTimers();
    const { result, rerender } = renderHook(({ words }) => useTranslationNote(words, translate, 1000), {
      wrapper: wrap('beginner'),
      initialProps: { words: [] as string[] },
    });
    expect(result.current).toBeNull();
    rerender({ words: ['tea'] });
    expect(result.current).toBeNull(); // not before the lookup is done
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toEqual({ word: 'tea', text: 'чай' });
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current).toBeNull();
  });

  it('shows nothing for a word without a translation, and drops the note of an older word', async () => {
    const { result, rerender } = renderHook(({ words }) => useTranslationNote(words, translate), {
      wrapper: wrap('elementary'),
      initialProps: { words: ['tea'] },
    });
    await waitFor(() => expect(result.current).toEqual({ word: 'tea', text: 'чай' }));
    rerender({ words: ['zzz', 'tea'] });
    expect(result.current).toBeNull();
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toBeNull();
  });

  it('ignores a lookup that finishes after the next word', async () => {
    const resolvers: ((text: string | null) => void)[] = [];
    const slow = () => new Promise<string | null>((r) => resolvers.push(r));
    const { result, rerender } = renderHook(({ words }) => useTranslationNote(words, slow), {
      wrapper: wrap('beginner'),
      initialProps: { words: ['tea'] },
    });
    rerender({ words: ['ear', 'tea'] });
    await act(async () => resolvers[0]?.('x'));
    expect(result.current).toBeNull();
  });

  it('does nothing above pre-intermediate', async () => {
    const fetcher = jest.fn(translate);
    const { result } = renderHook(() => useTranslationNote(['tea'], fetcher), { wrapper: wrap('intermediate') });
    await act(async () => Promise.resolve());
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it('uses the translations of the loaded rounds by default', async () => {
    useRoundsStore.getState().keep({ bigWord: 'seeded', answers: [], translations: { kitchen: 'кухня' } });
    const { result } = renderHook(() => useTranslationNote(['kitchen']), { wrapper: wrap('beginner') });
    await waitFor(() => expect(result.current).toEqual({ word: 'kitchen', text: 'кухня' }));
  });
});

import { renderHook } from '@testing-library/react';
import { useRecordRound } from '../../../../src/games/word-builder/hooks/useRecordRound';
import { useAppStore } from '../../../../src/store/appStore';
import type { WordBuilderRound } from '../../../../src/types/results';

const STORED: WordBuilderRound = {
  clientId: 's-1',
  playedAt: '2026-12-16T10:00:00.000Z',
  durationMinutes: 3,
  minWordLength: 3,
  bigWord: 'trouble',
  dailyDate: '2026-12-16',
  foundWords: ['rot'],
  missedCount: 2,
};

const args = { counted: false, bigWord: 'trouble', words: ['rot'], possible: ['rot'], durationMinutes: 3, minWordLength: 3, dailyDate: null, stored: STORED };

describe('useRecordRound: a round the database wrote', () => {
  it('adds it to the account’s rounds and returns it, without sending it', () => {
    const addRound = jest.fn();
    useAppStore.setState({ addRound, auth: { status: 'signedIn', user: { id: 'u' } } } as never);
    const { result } = renderHook(() => useRecordRound(args));
    expect(result.current).toBe(STORED);
    expect(addRound).toHaveBeenCalledWith(STORED);
  });

  it('only shows it when nobody is signed in', () => {
    const addRound = jest.fn();
    useAppStore.setState({ addRound } as never);
    const { result } = renderHook(() => useRecordRound(args));
    expect(result.current).toBe(STORED);
    expect(addRound).not.toHaveBeenCalled();
  });
});

import type { GameState } from '../../../../src/games/word-builder/types/game';
import { gameReducer, initialGameState, longestWord, sortForResults } from '../../../../src/games/word-builder/utils/game';

const dictionary = new Set(['tea', 'ear', 'cheat']);
const playing: GameState = { phase: 'playing', bigWord: 'teacher', minLength: 3, words: [], error: null };

describe('gameReducer', () => {
  it('starts a game with a fresh state', () => {
    const state = gameReducer(
      { ...playing, words: ['old'] },
      { type: 'start', bigWord: 'teacher' },
    );
    expect(state).toEqual(playing);
  });

  it('adds accepted words, newest first', () => {
    let state = gameReducer(playing, { type: 'submit', word: 'tea', dictionary });
    state = gameReducer(state, { type: 'submit', word: 'ear', dictionary });
    expect(state.words).toEqual(['ear', 'tea']);
  });

  it('records the error for a rejected word and keeps the list', () => {
    const state = gameReducer(playing, { type: 'submit', word: 'xyz', dictionary });
    expect(state.error).toBe('bad-letters');
    expect(state.words).toEqual([]);
  });

  it('clears the error after a valid word', () => {
    const failed = gameReducer(playing, { type: 'submit', word: 'xyz', dictionary });
    expect(gameReducer(failed, { type: 'submit', word: 'tea', dictionary }).error).toBeNull();
  });

  it('ignores submissions outside of play', () => {
    const idle = { ...playing, phase: 'finished' as const };
    expect(gameReducer(idle, { type: 'submit', word: 'tea', dictionary })).toBe(idle);
  });

  it('clears the error', () => {
    const failed = { ...playing, error: 'duplicate' as const };
    expect(gameReducer(failed, { type: 'clearError' }).error).toBeNull();
    expect(gameReducer(playing, { type: 'clearError' })).toBe(playing);
  });

  it('accepts an online-verified word but still applies the other rules', () => {
    const accepted = gameReducer(playing, { type: 'acceptVerified', word: 'each', bigWord: 'teacher' });
    expect(accepted.words).toEqual(['each']);
    const dup = gameReducer(accepted, { type: 'acceptVerified', word: 'each', bigWord: 'teacher' });
    expect(dup.words).toEqual(['each']);
    expect(dup.error).toBe('duplicate');
  });

  it('ignores online results for another round or a finished game', () => {
    expect(gameReducer(playing, { type: 'acceptVerified', word: 'rare', bigWord: 'other' })).toBe(playing);
    const finished = { ...playing, phase: 'finished' as const };
    expect(gameReducer(finished, { type: 'acceptVerified', word: 'each', bigWord: 'teacher' })).toBe(finished);
  });

  it('shows the rejection of an online lookup', () => {
    expect(gameReducer(playing, { type: 'reject', error: 'check-failed', bigWord: 'teacher' }).error).toBe(
      'check-failed',
    );
    expect(gameReducer(playing, { type: 'reject', error: 'not-a-word', bigWord: 'other' })).toBe(playing);
    const finished = { ...playing, phase: 'finished' as const };
    expect(gameReducer(finished, { type: 'reject', error: 'not-a-word', bigWord: 'teacher' })).toBe(finished);
  });

  it('flags non-English characters only while playing', () => {
    expect(gameReducer(playing, { type: 'badCharacters' }).error).toBe('non-english');
    expect(gameReducer(initialGameState, { type: 'badCharacters' })).toBe(initialGameState);
  });

  it('finishes only a running game', () => {
    expect(gameReducer(playing, { type: 'finish' }).phase).toBe('finished');
    expect(gameReducer(initialGameState, { type: 'finish' })).toBe(initialGameState);
  });

  it('resets to the initial state', () => {
    expect(gameReducer(playing, { type: 'reset' })).toBe(initialGameState);
  });
});

describe('results helpers', () => {
  it('finds the longest word', () => {
    expect(longestWord([])).toBeNull();
    expect(longestWord(['tea', 'cheat', 'ear'])).toBe('cheat');
  });
  it('sorts longest first, then alphabetically', () => {
    expect(sortForResults(['tea', 'cheat', 'ear'])).toEqual(['cheat', 'ear', 'tea']);
  });
});

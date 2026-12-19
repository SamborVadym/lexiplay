import { FALLBACK_PICTURES } from '../../../../src/games/picture-match/data/fallbackPictures';
import type { RoundState } from '../../../../src/games/picture-match/types/picture';
import { checkLocally, initialRound, isNamed, localRound, reduceRound, ROUND_LENGTH, starsOf } from '../../../../src/games/picture-match/utils/round';

const PICTURES = [
  { id: 1, emoji: '🐱', options: ['dog', 'cat', 'cow'] },
  { id: 2, emoji: '🍎', options: ['apple', 'pear', 'lemon'] },
];

const playing = (): RoundState => reduceRound(reduceRound(initialRound, { type: 'loading' }), { type: 'loaded', pictures: PICTURES });

describe('a round', () => {
  it('greys out wrong words, then names the picture; only a first tap is a star', () => {
    let state = reduceRound(playing(), { type: 'checking' });
    expect(state.checking).toBe(true);
    state = reduceRound(state, { type: 'replied', option: 'dog', reply: { correct: false } });
    expect(state).toMatchObject({ wrong: ['dog'], checking: false });
    expect(isNamed(state)).toBe(false);
    // "Next" waits for the picture to be named.
    expect(reduceRound(state, { type: 'next' })).toBe(state);
    state = reduceRound(state, { type: 'replied', option: 'cat', reply: { correct: true, word: 'cat', uk: 'кіт', firstTry: false } });
    expect(isNamed(state)).toBe(true);
    expect(state.named).toEqual([{ emoji: '🐱', word: 'cat', uk: 'кіт', firstTry: false }]);
    // A late reply for a named picture changes nothing but the waiting.
    expect(reduceRound(state, { type: 'replied', option: 'cow', reply: { correct: false } }).wrong).toEqual(['dog']);
    state = reduceRound(state, { type: 'next' });
    expect(state).toMatchObject({ step: 1, wrong: [] });
    state = reduceRound(state, { type: 'replied', option: 'apple', reply: { correct: true, word: 'apple', uk: 'яблуко', firstTry: true } });
    state = reduceRound(state, { type: 'next' });
    expect(state.phase).toBe('finished');
    expect(starsOf(state.named)).toBe(1);
  });

  it('notes a tap that couldn’t be checked, and ignores replies outside a round', () => {
    expect(reduceRound(playing(), { type: 'failed' })).toMatchObject({ failed: true, checking: false });
    expect(reduceRound(initialRound, { type: 'replied', option: 'cat', reply: { correct: false } }).wrong).toEqual([]);
  });
});

describe('the bundled round', () => {
  it('has ten different pictures, each with its word and two others from its group', () => {
    const { pictures, answers } = localRound(FALLBACK_PICTURES, Math.random);
    expect(pictures).toHaveLength(ROUND_LENGTH);
    expect(new Set(answers.map(({ word }) => word)).size).toBe(ROUND_LENGTH);
    pictures.forEach((picture, index) => {
      const answer = answers[index];
      expect(picture).toMatchObject({ id: index + 1, emoji: answer?.emoji });
      expect(picture.options).toHaveLength(3);
      expect(picture.options).toContain(answer?.word);
      const groups = picture.options.map((word) => FALLBACK_PICTURES.find((p) => p.word === word)?.category);
      expect(new Set(groups)).toEqual(new Set([answer?.category]));
    });
  });

  it('checks a tap without giving the answer away', () => {
    const cat = { emoji: '🐱', word: 'cat', uk: 'кіт', category: 'animals' as const };
    expect(checkLocally(cat, 'dog', true)).toEqual({ correct: false });
    expect(checkLocally(cat, 'cat', true)).toEqual({ correct: true, word: 'cat', uk: 'кіт', firstTry: true });
  });
});

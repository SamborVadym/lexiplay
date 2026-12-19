import {
  backToShow,
  BACK_KEY,
  CARD_BACKS,
  FAST_MS,
  isCardBackId,
  loadBack,
  newBacks,
  saveBack,
  unlockedBacks,
} from '../../../../src/games/memory-match/utils/backs';

const none = { boards: 0, clean: 0, fastestMs: null, duelWins: 0 };

describe('card backs', () => {
  it('has the classic back first and every back once', () => {
    expect(CARD_BACKS[0]?.id).toBe('classic');
    expect(new Set(CARD_BACKS.map(({ id }) => id)).size).toBe(CARD_BACKS.length);
  });

  it('unlocks each back by its achievement, and only the classic one signed out', () => {
    expect(unlockedBacks(null)).toEqual(['classic']);
    expect(unlockedBacks(none)).toEqual(['classic']);
    expect(unlockedBacks({ ...none, boards: 1 })).toEqual(['classic', 'stars']);
    expect(unlockedBacks({ ...none, boards: 1, clean: 1 })).toEqual(['classic', 'stars', 'emerald']);
    expect(unlockedBacks({ ...none, fastestMs: FAST_MS })).toEqual(['classic']);
    expect(unlockedBacks({ ...none, fastestMs: FAST_MS - 1 })).toEqual(['classic', 'lightning']);
    expect(unlockedBacks({ ...none, boards: 10 })).toEqual(['classic', 'stars', 'waves']);
    expect(unlockedBacks({ ...none, duelWins: 1 })).toEqual(['classic', 'crown']);
    expect(unlockedBacks({ boards: 50, clean: 3, fastestMs: 20000, duelWins: 2 })).toEqual(CARD_BACKS.map(({ id }) => id));
  });

  it('shows the picked back only while it is unlocked', () => {
    expect(backToShow('stars', ['classic', 'stars']).id).toBe('stars');
    expect(backToShow('galaxy', ['classic', 'stars']).id).toBe('classic');
  });

  it('tells which backs are new', () => {
    expect(newBacks(['classic'], ['classic', 'stars', 'emerald'])).toEqual(['stars', 'emerald']);
    expect(newBacks(['classic', 'stars'], ['classic', 'stars'])).toEqual([]);
  });

  it('knows a back id', () => {
    expect(isCardBackId('crown')).toBe(true);
    expect(isCardBackId('gold')).toBe(false);
    expect(isCardBackId(3)).toBe(false);
  });

  it('keeps the pick in sessionStorage, and falls back to the classic back', () => {
    expect(loadBack()).toBe('classic');
    saveBack('waves');
    expect(sessionStorage.getItem(BACK_KEY)).toBe('waves');
    expect(loadBack()).toBe('waves');
    sessionStorage.setItem(BACK_KEY, 'nope');
    expect(loadBack()).toBe('classic');
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } } as unknown as Storage;
    expect(loadBack(broken)).toBe('classic');
    expect(() => saveBack('stars', broken)).not.toThrow();
  });
});

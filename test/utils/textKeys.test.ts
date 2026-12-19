import { signInTitleKey } from '../../src/utils/credentials';
import { boardStatus, climbKey, dailyRankKey } from '../../src/utils/leaderboard';
import { buttonKey } from '../../src/utils/league';
import type { MyLeague } from '../../src/types/league';

const league = (patch: Partial<MyLeague>): MyLeague => ({ tier: 'silver', place: 2, size: 20, promote: 5, demote: 5, toPromotion: null, toSafety: null, ...patch }) as MyLeague;

describe('which text a card shows', () => {
  it('board status', () => {
    expect(boardStatus(false, null)).toBe('loading');
    expect(boardStatus(true, null)).toBe('failed');
    expect(boardStatus(true, { top: [] })).toBe('ready');
  });

  it('leaderboard button', () => {
    expect(climbKey(false, false)).toBe('stats.climbStart');
    expect(climbKey(true, false)).toBe('stats.climbTop');
    expect(climbKey(true, true, 'memory-match')).toBe('stats.climbFaster');
    expect(climbKey(true, true)).toBe('stats.climb');
  });

  it('daily board rank line', () => {
    expect(dailyRankKey(true, true)).toBe('dailyBoard.rank');
    expect(dailyRankKey(false, true)).toBe('dailyBoard.notPlayed');
    expect(dailyRankKey(false, false)).toBe('dailyBoard.signIn');
  });

  it('league button', () => {
    expect(buttonKey(league({ toPromotion: 40 }))).toBe('league.climb');
    expect(buttonKey(league({}))).toBe('league.keep');
    expect(buttonKey(league({ place: 10 }))).toBe('league.play');
    expect(buttonKey(league({ tier: null }))).toBe('league.play');
  });

  it('sign-in title', () => {
    expect(signInTitleKey(true, false)).toBe('auth.sent.title');
    expect(signInTitleKey(false, true)).toBe('auth.title.signUp');
    expect(signInTitleKey(false, false)).toBe('auth.title.signIn');
  });
});

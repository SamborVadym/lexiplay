import { resultNoteKey } from '../../../../src/games/memory-match/utils/results';

const base = { online: true, signedIn: true, paced: true, ms: 30000, bestMs: 40000 };

describe('resultNoteKey', () => {
  it.each([
    [{ online: false }, 'results.offline'],
    [{ signedIn: false }, 'results.signIn'],
    [{ paced: false }, 'results.tooFast'],
    [{ bestMs: null }, 'results.first'],
    [{}, 'results.record'],
    [{ ms: 45000 }, 'results.best'],
  ])('%o says %s', (overrides, key) => {
    expect(resultNoteKey({ ...base, ...overrides })).toBe(key);
  });
});

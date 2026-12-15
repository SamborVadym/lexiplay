import {
  scoreUpdateFromRounds,
  scoresFromRounds,
  statsFromRounds,
  streakFromRounds,
} from '../../../../src/games/word-builder/utils/accountStats';
import type { WordBuilderRound } from '../../../../src/types/results';
import { ROUND } from '../../../mocks/results';

const round = (clientId: string, values: Partial<WordBuilderRound>): WordBuilderRound => ({ ...ROUND, clientId, ...values });

const ROUNDS = [
  round('a', { bigWord: 'trouble', foundWords: ['rot', 'tub', 'blue'] }),
  round('b', { bigWord: 'trouble', foundWords: ['rot'], dailyDate: '2026-12-14' }),
  round('c', { bigWord: 'kitchen', foundWords: ['kit', 'hen'], dailyDate: '2026-12-15' }),
  round('d', { bigWord: 'kitchen', foundWords: ['kit', 'hen', 'ink', 'thin', 'chin'], durationMinutes: 5 }),
];

describe('stats from the account', () => {
  it('counts games, words and the best round across every rule set', () => {
    expect(statsFromRounds(ROUNDS)).toEqual({ games: 4, totalWords: 11, best: 5 });
    expect(statsFromRounds([])).toEqual({ games: 0, totalWords: 0, best: 0 });
  });

  it('keeps best scores per rule set and per big word', () => {
    expect(scoresFromRounds(ROUNDS, '3m-min3')).toEqual({ overall: 3, words: { trouble: 3, kitchen: 2 } });
    expect(scoresFromRounds(ROUNDS, '5m-min3')).toEqual({ overall: 5, words: { kitchen: 5 } });
    expect(scoresFromRounds(ROUNDS, '1m-min5')).toEqual({ overall: 0, words: {} });
  });

  it('says whether a just-finished round beat the best for its word', () => {
    const better = round('e', { bigWord: 'kitchen', foundWords: ['kit', 'hen', 'ink'] });
    const update = scoreUpdateFromRounds([better, ...ROUNDS], better);
    expect(update).toEqual({
      previous: { overall: 3, words: { trouble: 3, kitchen: 2 } },
      current: { overall: 3, words: { trouble: 3, kitchen: 3 } },
      isNewBest: true,
    });
    // Not in the list yet (just sent): the same answer.
    expect(scoreUpdateFromRounds(ROUNDS, better)).toEqual(update);
    expect(scoreUpdateFromRounds(ROUNDS, round('f', { bigWord: 'trouble', foundWords: ['rot'] })).isNewBest).toBe(false);
  });

  it('replays the daily streak from the days a daily round was played', () => {
    expect(streakFromRounds(ROUNDS)).toEqual({ lastDate: '2026-12-15', streak: 2, days: ['2026-12-14', '2026-12-15'] });
    const gap = [round('x', { dailyDate: '2026-12-10' }), round('y', { dailyDate: '2026-12-12' }), round('z', { dailyDate: '2026-12-12' })];
    expect(streakFromRounds(gap)).toEqual({ lastDate: '2026-12-12', streak: 1, days: ['2026-12-10', '2026-12-12'] });
    expect(streakFromRounds([])).toEqual({ lastDate: null, streak: 0, days: [] });
  });
});

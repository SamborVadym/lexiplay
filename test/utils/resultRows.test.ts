import { fromRoundRow, fromTestRow, toRoundRow, toTestRow } from '../../src/utils/resultRows';
import { ROUND, TEST } from '../mocks/results';

describe('result rows', () => {
  it('turns a round into a row and back', () => {
    const row = toRoundRow(ROUND, true);
    expect(row).toEqual({
      client_id: 'c-1',
      played_at: '2026-12-15T10:00:00.000Z',
      duration_minutes: 3,
      min_word_length: 3,
      big_word: 'trouble',
      daily_date: '2026-12-15',
      found_words: ['rot', 'tub'],
      missed_count: 40,
      deferred: true,
    });
    expect(fromRoundRow({ ...row, id: 7, words_found: 2 })).toEqual(ROUND);
    expect(fromRoundRow({ ...row, daily_date: null, found_words: 'x' })).toMatchObject({ dailyDate: null, foundWords: [] });
  });

  it('turns a typing test into a row and back, numbers that arrive as text included', () => {
    const row = toTestRow(TEST, false);
    expect(row).toMatchObject({ client_id: 't-1', duration_s: 60, raw_wpm: 55, stop_on_error: true, deferred: false });
    expect(fromTestRow({ ...row, wpm: '52.5', accuracy: '97.4' })).toEqual(TEST);
  });

  it('ignores anything that is not a result', () => {
    expect(fromRoundRow(null)).toBeNull();
    expect(fromRoundRow({ client_id: 3 })).toBeNull();
    expect(fromTestRow('x')).toBeNull();
    expect(fromTestRow({ client_id: 'a', played_at: 5 })).toMatchObject({ playedAt: '', stopOnError: false });
  });
});

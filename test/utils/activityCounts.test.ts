import { activityDays, countByDay, dailyProgress, mergeCounts } from '../../src/utils/activity';
import { parseActivityCounts } from '../../src/utils/activityCounts';

describe('results per day from the database', () => {
  it('reads a list of days and counts, and nothing else', () => {
    expect(parseActivityCounts([{ day: '2026-12-18', count: 2 }, { day: '2026-12-19', count: 1 }])).toEqual(new Map([['2026-12-18', 2], ['2026-12-19', 1]]));
    expect(parseActivityCounts([])).toEqual(new Map());
    expect(parseActivityCounts(null)).toBeNull();
    expect(parseActivityCounts('x')).toBeNull();
    expect(parseActivityCounts([null])).toBeNull();
    expect(parseActivityCounts([{ day: '19.12.2026', count: 1 }])).toBeNull();
    expect(parseActivityCounts([{ day: '2026-12-19', count: '1' }])).toBeNull();
    expect(parseActivityCounts([{ day: '2026-12-19', count: 0 }])).toBeNull();
    expect(parseActivityCounts([{ day: '2026-12-19', count: 1.5 }])).toBeNull();
  });

  it('keeps the larger count per day when merging', () => {
    const merged = mergeCounts(new Map([['2026-12-18', 5], ['2026-12-17', 1]]), new Map([['2026-12-18', 2], ['2026-12-19', 1]]));
    expect(merged).toEqual(new Map([['2026-12-18', 5], ['2026-12-17', 1], ['2026-12-19', 1]]));
  });

  it('gives the same streak and grid from counts as from results', () => {
    const now = new Date(2026, 11, 19, 12);
    const results = [{ playedAt: new Date(2026, 11, 19, 9).toISOString() }, { playedAt: new Date(2026, 11, 18, 9).toISOString() }, { playedAt: new Date(2026, 11, 18, 10).toISOString() }];
    const counts = countByDay(results);
    expect(dailyProgress(counts, now, 3)).toEqual(dailyProgress(results, now, 3));
    expect(dailyProgress(counts, now, 3)).toMatchObject({ streak: 2, today: 1 });
    expect(activityDays(counts, now)).toEqual(activityDays(results, now));
  });

  it('counts a streak past what the loaded rows could show', () => {
    const now = new Date(2026, 11, 19, 12);
    const counts = new Map(Array.from({ length: 120 }, (_, i) => [`${new Date(2026, 11, 19 - i).getFullYear()}-${String(new Date(2026, 11, 19 - i).getMonth() + 1).padStart(2, '0')}-${String(new Date(2026, 11, 19 - i).getDate()).padStart(2, '0')}`, 1]));
    expect(dailyProgress(counts, now, 3).streak).toBe(120);
  });
});

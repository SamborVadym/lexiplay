import { activityDays, chartPoints, dailyProgress, dayKey, personalRecords, speedTrend } from '../../src/utils/activity';
import { ROUND, TEST } from '../mocks/results';

const at = (day: string, hour = 12) => ({ playedAt: new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).toISOString() });
const NOW = new Date('2026-12-16T15:00:00');

describe('activity', () => {
  it('names local days', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('counts the streak up to today, or up to yesterday until today ends', () => {
    expect(dailyProgress([at('2026-12-16'), at('2026-12-16', 9), at('2026-12-15'), at('2026-12-13')], NOW, 3)).toEqual({
      streak: 2,
      today: 2,
      goal: 3,
      playedToday: true,
    });
    expect(dailyProgress([at('2026-12-15'), at('2026-12-14')], NOW, 3)).toMatchObject({ streak: 2, today: 0, playedToday: false });
    expect(dailyProgress([at('2026-12-13')], NOW, 3).streak).toBe(0);
  });

  it('lays out whole weeks from Monday, up to this week', () => {
    const days = activityDays([at('2026-12-16'), at('2026-12-16'), at('2026-12-07')], NOW, 2);
    expect(days).toHaveLength(14);
    expect(days[0]).toEqual({ day: '2026-12-07', count: 1 });
    expect(days.find(({ day }) => day === '2026-12-16')).toEqual({ day: '2026-12-16', count: 2 });
    expect(days.at(-1)?.day).toBe('2026-12-20');
  });

  it('finds the records per round and test length', () => {
    const records = personalRecords(
      [ROUND, { ...ROUND, foundWords: ['rot', 'tub', 'blue'] }, { ...ROUND, durationMinutes: 1, foundWords: ['rot'] }],
      [TEST, { ...TEST, wpm: 60 }, { ...TEST, durationS: 30, wpm: 70 }],
    );
    expect(records).toEqual({
      rounds: 3,
      tests: 3,
      wordsFound: 6,
      bestWords: [
        { minutes: 3, words: 3 },
        { minutes: 1, words: 1 },
      ],
      bestWpm: [
        { seconds: 60, wpm: 60 },
        { seconds: 30, wpm: 70 },
      ],
    });
  });

  it('gives the last speeds oldest first, as chart points', () => {
    const tests = [
      { ...TEST, playedAt: '2026-12-15T10:00:00Z', wpm: 40 },
      { ...TEST, playedAt: '2026-12-14T10:00:00Z', wpm: 30 },
      { ...TEST, playedAt: '2026-12-16T10:00:00Z', wpm: 50 },
    ];
    expect(speedTrend(tests, 2)).toEqual([40, 50]);
    expect(chartPoints([30, 40, 50], 100, 10)).toBe('0,10 50,5 100,0');
    expect(chartPoints([5], 100, 10)).toBe('0,10');
    expect(chartPoints([], 100, 10)).toBe('');
  });
});

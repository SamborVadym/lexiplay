import { dayStreak, parseSentenceStats, percent, seconds, topicName, weakestFirst } from '../../src/utils/sentenceStats';

const RAW = {
  answered: 20,
  solved: 18,
  first_try: 15,
  average_ms: 8400,
  best_ms: null,
  best: '7',
  days: ['2026-12-16', 'bad', '2026-12-18'],
  topics: [{ topic: 'word-order', answered: 4, first_try: 1 }, { topic: 'questions', answered: 2, first_try: 2 }, { nope: true }],
  tricky: [{ id: 's1', sentence: 'Where do you live?', translation_uk: 'Де ти живеш?', misses: 2 }, { id: 's2' }],
};

describe('Sentence Builder stats', () => {
  it('reads the database’s answer, leaving out broken parts', () => {
    expect(parseSentenceStats(RAW)).toEqual({
      answered: 20,
      solved: 18,
      firstTry: 15,
      averageMs: 8400,
      bestMs: null,
      best: 7,
      days: ['2026-12-16', '2026-12-18'],
      topics: [
        { topic: 'word-order', answered: 4, firstTry: 1 },
        { topic: 'questions', answered: 2, firstTry: 2 },
      ],
      tricky: [{ id: 's1', sentence: 'Where do you live?', translationUk: 'Де ти живеш?', misses: 2 }],
    });
    expect(parseSentenceStats({ ...RAW, days: null, topics: 'x', tricky: undefined })).toMatchObject({ days: [], topics: [], tricky: [] });
    expect(parseSentenceStats({ ...RAW, answered: -1 })).toBeNull();
    expect(parseSentenceStats(null)).toBeNull();
  });

  it('counts days in a row up to today, or up to yesterday while today is still open', () => {
    const now = new Date(2026, 11, 18, 10);
    expect(dayStreak(['2026-12-16', '2026-12-17', '2026-12-18'], now)).toBe(3);
    expect(dayStreak(['2026-12-15', '2026-12-16', '2026-12-17'], now)).toBe(3);
    expect(dayStreak(['2026-12-15'], now)).toBe(0);
    expect(dayStreak([], now)).toBe(0);
  });

  it('puts the weakest topic first and writes numbers', () => {
    expect(weakestFirst([{ topic: 'b', answered: 2, firstTry: 2 }, { topic: 'a', answered: 4, firstTry: 1 }, { topic: 'c', answered: 1, firstTry: 1 }]).map(({ topic }) => topic)).toEqual(['a', 'b', 'c']);
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBe(0);
    expect(seconds(8449)).toBe(8.4);
    expect(topicName('indirect-questions')).toBe('Indirect questions');
  });
});

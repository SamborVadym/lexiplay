import type { Board } from './leaderboard';

/** The daily challenge's board for one Kyiv day: Daily #number. Scores are words found. */
export type DailyBoard = Board & { day: string; number: number };

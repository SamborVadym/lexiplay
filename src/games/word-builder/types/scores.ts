export type Scores = { overall: number; words: Record<string, number> };

export type ScoreUpdate = { previous: Scores; current: Scores; isNewBest: boolean };

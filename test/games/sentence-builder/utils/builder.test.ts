import type { BankSentence, BuilderState, CheckReply, Puzzle } from '../../../../src/games/sentence-builder/types/sentences';
import {
  checkLocally,
  formatDuration,
  initialBuilderState,
  pickSentences,
  placedWords,
  poolTiles,
  reduceBuilder,
  sentenceText,
  summarize,
  toPuzzle,
  toSeconds,
  topicLabel,
} from '../../../../src/games/sentence-builder/utils/builder';
import { createRandom } from '../../../../src/utils/seededRandom';

const sentence = (id: string, level: BankSentence['level'], tiles: string[], answers = [tiles.join(' ')]): BankSentence => ({
  id,
  topic: 'word-order',
  level,
  tiles,
  ending: '.',
  translationUk: 'Переклад',
  answers,
});

const PUZZLE: Puzzle = { id: 'p1', topic: 'questions', level: 'A1', tiles: ['you', 'where', 'live', 'do'], ending: '?', translationUk: 'Де ти живеш?' };
const RIGHT: CheckReply = { correct: true, done: true, answer: ['where', 'do', 'you', 'live'], streak: 1, best: 1 };

const playing = (puzzles: Puzzle[] = [PUZZLE]): BuilderState => reduceBuilder(initialBuilderState, { type: 'loaded', puzzles, practice: false, now: 1000 });
const placeAll = (state: BuilderState, order: number[]) => order.reduce((next, tile) => reduceBuilder(next, { type: 'place', tile }), state);

describe('the Sentence Builder reducer', () => {
  it('places tiles at the end or before a word, moves a placed one, and removes and clears', () => {
    let state = placeAll(playing(), [1, 3]);
    expect(placedWords(state)).toEqual(['where', 'do']);
    state = reduceBuilder(state, { type: 'place', tile: 0, at: 1 });
    expect(placedWords(state)).toEqual(['where', 'you', 'do']);
    // Dragging "where" to before "do" (position 2) puts it right before "do".
    state = reduceBuilder(state, { type: 'place', tile: 1, at: 2 });
    expect(placedWords(state)).toEqual(['you', 'where', 'do']);
    state = reduceBuilder(state, { type: 'place', tile: 2, at: 0 });
    expect(placedWords(state)).toEqual(['live', 'you', 'where', 'do']);
    expect(poolTiles(PUZZLE, state.placed)).toEqual([]);
    state = reduceBuilder(state, { type: 'remove', position: 0 });
    expect(placedWords(state)).toEqual(['you', 'where', 'do']);
    expect(reduceBuilder(state, { type: 'remove', position: 9 })).toBe(state);
    expect(reduceBuilder(state, { type: 'place', tile: 9 })).toBe(state);
    expect(reduceBuilder(state, { type: 'clear' }).placed).toEqual([]);
  });

  it('checks only a complete sentence, keeps the tiles after a first wrong try, and finishes on the next check', () => {
    let state = placeAll(playing(), [0, 1, 2]);
    expect(reduceBuilder(state, { type: 'check' })).toBe(state);
    state = reduceBuilder(placeAll(state, [3]), { type: 'check' });
    expect(state.checking).toBe(true);
    // Nothing moves while it is being checked.
    expect(reduceBuilder(state, { type: 'clear' })).toBe(state);
    state = reduceBuilder(state, { type: 'checked', reply: { correct: false, done: false, answer: null, streak: 0, best: 2 }, now: 2000 });
    expect(state).toMatchObject({ checking: false, tries: 1, placed: [0, 1, 2, 3], best: 2 });
    state = reduceBuilder(state, { type: 'check' });
    state = reduceBuilder(state, { type: 'checked', reply: { ...RIGHT, streak: 0 }, now: 5000 });
    expect(state.results[0]).toMatchObject({ solved: true, firstTry: false, ms: 4000 });
    expect(reduceBuilder(state, { type: 'checked', reply: RIGHT, now: 6000 })).toBe(state);
    state = reduceBuilder(state, { type: 'next', now: 6000 });
    expect(state).toMatchObject({ step: 1, finishedAt: 6000, reveal: null });
    expect(reduceBuilder(state, { type: 'next', now: 7000 })).toBe(state);
    expect(reduceBuilder(state, { type: 'place', tile: 0 })).toBe(state);
  });

  it('keeps the tiles when a check fails, and ignores a failure with nothing being checked', () => {
    const complete = placeAll(playing(), [1, 3, 0, 2]);
    const failed = reduceBuilder(reduceBuilder(complete, { type: 'check' }), { type: 'failed' });
    expect(failed).toMatchObject({ checking: false, failed: true, placed: [1, 3, 0, 2] });
    expect(reduceBuilder(complete, { type: 'failed' })).toBe(complete);
    expect(reduceBuilder(complete, { type: 'next', now: 1 })).toBe(complete);
  });

  it('carries the streak into the next set and forgets it on restart', () => {
    const done = reduceBuilder(reduceBuilder(placeAll(playing(), [1, 3, 0, 2]), { type: 'check' }), { type: 'checked', reply: { ...RIGHT, streak: 4, best: 4 }, now: 2000 });
    expect(reduceBuilder(done, { type: 'loading' })).toMatchObject({ phase: 'loading', streak: 4, results: [] });
    expect(reduceBuilder(done, { type: 'restart' })).toBe(initialBuilderState);
    expect(reduceBuilder(initialBuilderState, { type: 'place', tile: 0 })).toBe(initialBuilderState);
  });

  it('sums up a set: solved, first tries, times, topics and the ones to look at again', () => {
    let state = playing([PUZZLE, { ...PUZZLE, id: 'p2', topic: 'word-order' }]);
    state = reduceBuilder(reduceBuilder(placeAll(state, [1, 3, 0, 2]), { type: 'check' }), { type: 'checked', reply: RIGHT, now: 3000 });
    state = reduceBuilder(state, { type: 'next', now: 3000 });
    state = reduceBuilder(reduceBuilder(placeAll(state, [0, 1, 2, 3]), { type: 'check' }), { type: 'checked', reply: { correct: false, done: false, answer: null, streak: 0, best: 1 }, now: 4000 });
    state = reduceBuilder(reduceBuilder(state, { type: 'check' }), { type: 'checked', reply: { ...RIGHT, correct: false, streak: 0 }, now: 7000 });
    state = reduceBuilder(state, { type: 'next', now: 8000 });
    expect(summarize(state)).toMatchObject({
      total: 2,
      solved: 1,
      firstTry: 1,
      elapsedMs: 7000,
      averageMs: 3000,
      topics: [
        { topic: 'questions', firstTry: 1, total: 1 },
        { topic: 'word-order', firstTry: 0, total: 1 },
      ],
      streak: 0,
      best: 1,
      practice: false,
    });
    expect(summarize(state).missed.map(({ puzzle }) => puzzle.id)).toEqual(['p2']);
    expect(summarize(initialBuilderState)).toMatchObject({ total: 0, averageMs: 0, elapsedMs: 0 });
  });
});

describe('checking in the browser', () => {
  const bank = sentence('b1', 'A1', ['we', 'went', 'home', 'yesterday'], ['we went home yesterday', 'yesterday we went home']);

  it('takes any right order on the first try and counts the streak', () => {
    expect(checkLocally(bank, ['yesterday', 'we', 'went', 'home'], 0, 2, 2)).toEqual({ correct: true, done: true, answer: ['yesterday', 'we', 'went', 'home'], streak: 3, best: 3 });
  });

  it('gives a second try, then shows the main order', () => {
    expect(checkLocally(bank, ['home', 'we', 'went', 'yesterday'], 0, 2, 5)).toEqual({ correct: false, done: false, answer: null, streak: 0, best: 5 });
    expect(checkLocally(bank, ['home', 'we', 'went', 'yesterday'], 1, 0, 5)).toEqual({ correct: false, done: true, answer: ['we', 'went', 'home', 'yesterday'], streak: 0, best: 5 });
    expect(checkLocally(bank, ['we', 'went', 'home', 'yesterday'], 1, 0, 5)).toMatchObject({ correct: true, streak: 0 });
  });
});

describe('Sentence Builder helpers', () => {
  it('picks the level’s window first, then the nearest levels', () => {
    const pool = [sentence('a', 'A1', ['a', 'b', 'c']), sentence('b', 'B2', ['a', 'b', 'd']), sentence('c', 'A2', ['a', 'b', 'e'])];
    expect(pickSentences(pool, 'A1', 3, createRandom(1)).map(({ id }) => id)).toEqual(['a', 'c', 'b']);
  });

  it('shuffles a bundled sentence into an order that is not a right one', () => {
    const puzzle = toPuzzle(sentence('a', 'A1', ['one', 'two', 'three'], ['one two three', 'three two one']), createRandom(7));
    expect(['one two three', 'three two one']).not.toContain(puzzle.tiles.join(' '));
    expect([...puzzle.tiles].sort()).toEqual(['one', 'three', 'two']);
    expect(puzzle).not.toHaveProperty('answers');
  });

  it('writes the sentence, the topic and the times', () => {
    expect(sentenceText(['where', 'do', 'you', 'live'], '?')).toBe('Where do you live?');
    expect(topicLabel('present-perfect')).toBe('Present perfect');
    expect(formatDuration(83000)).toBe('1:23');
    expect(toSeconds(8449)).toBe(8.4);
  });
});

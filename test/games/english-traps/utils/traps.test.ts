import type { Trap, TrapsState } from '../../../../src/games/english-traps/types/traps';
import { initialTrapsState, isFinished, presentTrap, reduceTraps, summarizeTraps } from '../../../../src/games/english-traps/utils/traps';

const trap = (id: string, topic: Trap['topic'] = 'calque'): Trap => ({
  id,
  topic,
  level: 'A2',
  prompt: `Prompt ${id} ___.`,
  options: ['right', 'wrong a', 'wrong b', 'wrong c'],
  correctIndex: 0,
  explanationUk: 'Пояснення.',
  example: 'An example.',
});

const loaded = (traps: Trap[]): TrapsState => reduceTraps(reduceTraps(initialTrapsState, { type: 'loading' }), { type: 'loaded', traps, seed: 42 });

describe('a round of traps', () => {
  it('shuffles the options the same way for the same seed and keeps track of the right one', () => {
    const shown = presentTrap(trap('a'), 42, 0);
    expect(shown).toEqual(presentTrap(trap('a'), 42, 0));
    expect(shown.options[shown.correct]).toBe('right');
    expect([...shown.options].sort()).toEqual(['right', 'wrong a', 'wrong b', 'wrong c']);
  });

  it('takes one answer per trap, moves on only after it, and sums up the round', () => {
    let state = loaded([trap('a', 'calque'), trap('b', 'false-friend')]);
    expect(reduceTraps(state, { type: 'next' })).toBe(state);
    const first = presentTrap(trap('a'), 42, 0);
    state = reduceTraps(state, { type: 'pick', index: first.correct });
    expect(reduceTraps(state, { type: 'pick', index: 3 })).toBe(state);
    state = reduceTraps(state, { type: 'next' });
    const second = presentTrap(trap('b', 'false-friend'), 42, 1);
    state = reduceTraps(state, { type: 'pick', index: (second.correct + 1) % 4 });
    state = reduceTraps(state, { type: 'next' });
    expect(isFinished(state)).toBe(true);
    expect(reduceTraps(state, { type: 'pick', index: 0 })).toBe(state);
    expect(reduceTraps(state, { type: 'next' })).toBe(state);
    const summary = summarizeTraps(state);
    expect(summary).toMatchObject({
      score: 1,
      total: 2,
      topics: [
        { topic: 'false-friend', correct: 0, total: 1 },
        { topic: 'calque', correct: 1, total: 1 },
      ],
    });
    expect(summary.missed.map(({ presented }) => presented.trap.id)).toEqual(['b']);
    expect(reduceTraps(initialTrapsState, { type: 'pick', index: 0 })).toBe(initialTrapsState);
  });
});

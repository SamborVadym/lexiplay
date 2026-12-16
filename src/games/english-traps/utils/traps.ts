import { createRandom, shuffle } from '../../../utils/seededRandom';
import type { PresentedTrap, TopicScore, Trap, TrapsAction, TrapsState, TrapsSummary, TrapTopic } from '../types/traps';

export const TRAP_COUNT = 10;

export const TRAP_TOPICS: readonly TrapTopic[] = ['false-friend', 'calque', 'preposition', 'confused-pair', 'grammar'];

export const initialTrapsState: TrapsState = { phase: 'intro', seed: 0, traps: [], step: 0, picks: [] };

export const isFinished = (state: TrapsState): boolean => state.phase === 'playing' && state.step >= state.traps.length;

export const reduceTraps = (state: TrapsState, action: TrapsAction): TrapsState => {
  switch (action.type) {
    case 'loading':
      return { ...initialTrapsState, phase: 'loading' };
    case 'loaded':
      return { phase: 'playing', seed: action.seed, traps: action.traps, step: 0, picks: [] };
    case 'pick':
      // One answer per trap: it can't be changed once the explanation is shown.
      return state.phase !== 'playing' || state.picks.length > state.step || isFinished(state)
        ? state
        : { ...state, picks: [...state.picks, action.index] };
    case 'next':
      return state.picks.length <= state.step || isFinished(state) ? state : { ...state, step: state.step + 1 };
  }
};

/** The trap with its options in this round's order (each trap has its own stream of the seed). */
export const presentTrap = (trap: Trap, seed: number, index: number): PresentedTrap => {
  const order = shuffle(
    trap.options.map((_, optionIndex) => optionIndex),
    createRandom((seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0),
  );
  return { trap, options: order.map((optionIndex) => trap.options[optionIndex] as string), correct: order.indexOf(trap.correctIndex) };
};

/** The score, the topics and the traps answered wrongly, for a finished round. */
export const summarizeTraps = (state: TrapsState): TrapsSummary => {
  const topics = new Map<TrapTopic, TopicScore>();
  const missed: TrapsSummary['missed'][number][] = [];
  let score = 0;
  state.traps.forEach((trap, index) => {
    const presented = presentTrap(trap, state.seed, index);
    const picked = state.picks[index];
    const right = picked === presented.correct;
    if (right) score += 1;
    else if (picked !== undefined) missed.push({ presented, picked });
    const topic = topics.get(trap.topic) ?? { topic: trap.topic, correct: 0, total: 0 };
    topics.set(trap.topic, { topic: trap.topic, correct: topic.correct + (right ? 1 : 0), total: topic.total + 1 });
  });
  return { score, total: state.traps.length, topics: TRAP_TOPICS.flatMap((topic) => topics.get(topic) ?? []), missed };
};

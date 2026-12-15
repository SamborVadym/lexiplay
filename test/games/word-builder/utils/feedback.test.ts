import { feedbackFor, playTones, TONES } from '../../../../src/games/word-builder/utils/feedback';
import type { GameState } from '../../../../src/games/word-builder/types/game';

const playing: GameState = { phase: 'playing', bigWord: 'teacher', minLength: 3, words: ['tea'], error: null };

describe('feedbackFor', () => {
  it('spots an accepted word, a rejected word and the end of the round', () => {
    expect(feedbackFor(playing, { ...playing, words: ['ear', 'tea'] })).toBe('accept');
    expect(feedbackFor(playing, { ...playing, error: 'duplicate' })).toBe('reject');
    const duplicate = { ...playing, error: 'duplicate' as const };
    expect(feedbackFor(duplicate, { ...duplicate })).toBe('reject'); // the same mistake again
    expect(feedbackFor(playing, { ...playing, phase: 'finished' })).toBe('finish');
  });

  it('ignores everything else', () => {
    expect(feedbackFor(playing, playing)).toBeNull();
    expect(feedbackFor(playing, { ...playing, error: 'non-english' })).toBeNull();
    expect(feedbackFor({ ...playing, error: 'duplicate' }, playing)).toBeNull();
    const idle: GameState = { ...playing, phase: 'idle', words: [] };
    expect(feedbackFor(idle, { ...playing, words: [] })).toBeNull();
    const finished: GameState = { ...playing, phase: 'finished' };
    expect(feedbackFor(finished, idle)).toBeNull();
  });
});

describe('playTones', () => {
  it('schedules one quiet oscillator per tone', () => {
    const gainParam = { setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn() };
    const gain = { gain: gainParam, connect: jest.fn((node: unknown) => node) };
    const oscillator = { type: '', frequency: { value: 0 }, connect: jest.fn(() => gain), start: jest.fn(), stop: jest.fn() };
    const context = {
      currentTime: 10,
      destination: {},
      createOscillator: jest.fn(() => oscillator),
      createGain: jest.fn(() => gain),
    } as unknown as AudioContext;
    playTones(context, 'finish');
    expect(context.createOscillator).toHaveBeenCalledTimes(TONES.finish.length);
    expect(oscillator.start).toHaveBeenLastCalledWith(10.26);
    expect(oscillator.stop).toHaveBeenLastCalledWith(10.5);
    expect(gain.connect).toHaveBeenCalledWith(context.destination);
    expect(Math.max(...gainParam.linearRampToValueAtTime.mock.calls.map(([v]) => v as number))).toBeLessThanOrEqual(0.1);
  });
});

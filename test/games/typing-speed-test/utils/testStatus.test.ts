import { testStatus } from '../../../../src/games/typing-speed-test/utils/session';

describe('testStatus', () => {
  it('puts the countdown between idle and running', () => {
    expect(testStatus('finished', 5)).toBe('finished');
    expect(testStatus('idle', 5)).toBe('countdown');
    expect(testStatus('idle', null)).toBe('idle');
    expect(testStatus('running', null)).toBe('running');
  });
});

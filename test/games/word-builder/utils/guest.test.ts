import { guestNameError, guestProblemKey } from '../../../../src/games/word-builder/utils/guest';

describe('guest names', () => {
  it('needs a name that follows the first-name rule', () => {
    expect(guestNameError(null)).toBe('nameMissing');
    expect(guestNameError('<b>')).toBe('nameInvalid');
    expect(guestNameError('Olena')).toBeNull();
    expect(guestNameError('Ольга')).toBeNull();
  });

  it('has a message for each problem', () => {
    expect(guestProblemKey('off')).toBe('duel.guest.off');
    expect(guestProblemKey('nameMissing')).toBe('duel.guest.nameMissing');
  });
});

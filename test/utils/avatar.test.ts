import { AVATAR_MAX_INPUT_BYTES, avatarFileError, avatarPath, centreSquare, initials } from '../../src/utils/avatar';

describe('avatar', () => {
  it('accepts common photo types up to 10 MB', () => {
    expect(avatarFileError({ type: 'image/png', size: 1000 })).toBeNull();
    expect(avatarFileError({ type: 'application/pdf', size: 1000 })).toBe('avatar.error.type');
    expect(avatarFileError({ type: 'image/jpeg', size: AVATAR_MAX_INPUT_BYTES + 1 })).toBe('avatar.error.size');
  });

  it('cuts the centred square', () => {
    expect(centreSquare(400, 300)).toEqual({ x: 50, y: 0, side: 300 });
    expect(centreSquare(300, 401)).toEqual({ x: 0, y: 51, side: 300 });
  });

  it('names each upload inside the owner folder', () => {
    expect(avatarPath('u1', 'image/webp', 42)).toBe('u1/avatar-42.webp');
    expect(avatarPath('u1', 'image/jpeg', 42)).toBe('u1/avatar-42.jpg');
  });

  it('makes initials from a name or an email', () => {
    expect(initials('olena@example.com')).toBe('O');
    expect(initials('olena.kovalenko@example.com')).toBe('OK');
    expect(initials('Olena Petrivna Kovalenko')).toBe('OP');
    expect(initials('')).toBe('');
  });
});

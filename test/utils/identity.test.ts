import { cleanText, getPublicName, identityError, nameError, nicknameError } from '../../src/utils/identity';

describe('identity', () => {
  it('cleans typed text', () => {
    expect(cleanText('  Olena   Petrivna ')).toBe('Olena Petrivna');
    expect(cleanText('   ')).toBeNull();
  });

  it('limits names to 40 characters', () => {
    expect(nameError(null)).toBeNull();
    expect(nameError('a'.repeat(40))).toBeNull();
    expect(nameError('a'.repeat(41))).toBe('identity.error.nameLength');
  });

  it('accepts 3–20 Latin or Ukrainian letters, digits, "_", "." and "-"', () => {
    expect(nicknameError(null)).toBeNull();
    expect(nicknameError('olena_k')).toBeNull();
    expect(nicknameError('Олена-2026')).toBeNull();
    expect(nicknameError('Їжачок.Ґ')).toBeNull();
    expect(nicknameError('ab')).toBe('identity.error.nicknameLength');
    expect(nicknameError('a'.repeat(21))).toBe('identity.error.nicknameLength');
    expect(nicknameError('olena k')).toBe('identity.error.nicknameChars');
    expect(nicknameError('ёжик')).toBe('identity.error.nicknameChars');
  });

  it('reports the first problem of the form', () => {
    expect(identityError({ firstName: 'Olena', lastName: null, nickname: 'olena' })).toBeNull();
    expect(identityError({ firstName: null, lastName: 'a'.repeat(41), nickname: 'x' })).toBe('identity.error.nameLength');
    expect(identityError({ firstName: null, lastName: null, nickname: 'x' })).toBe('identity.error.nicknameLength');
  });

  it('shows the nickname, else the first name, never anything else', () => {
    expect(getPublicName({ nickname: 'olena_k', firstName: 'Olena' })).toBe('olena_k');
    expect(getPublicName({ nickname: null, firstName: 'Olena' })).toBe('Olena');
    expect(getPublicName({ nickname: null, firstName: null })).toBeNull();
  });
});

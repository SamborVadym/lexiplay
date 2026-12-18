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
    expect(identityError({ firstName: null, lastName: 'a'.repeat(41), nickname: 'olena' })).toEqual({
      field: 'lastName',
      key: 'identity.error.nameLength',
    });
    // The nickname is required, and checked first.
    expect(identityError({ firstName: 'Olena', lastName: 'a'.repeat(41), nickname: null })).toEqual({
      field: 'nickname',
      key: 'identity.error.nicknameMissing',
    });
    expect(identityError({ firstName: null, lastName: null, nickname: 'x' })).toEqual({
      field: 'nickname',
      key: 'identity.error.nicknameLength',
    });
  });

  it('allows names in Latin, Ukrainian, with accents, apostrophes and hyphens, and nothing else', () => {
    for (const name of ['Анна-Марія', 'О’Коннор', 'Zoë', 'Łukasz Wójcik', "D'Arcy", 'Ґанна']) expect(nameError(name)).toBeNull();
    for (const name of ['Anna 😀', '<b>Anna</b>', 'Anna2', '---', "''"]) expect(nameError(name)).toBe('identity.error.nameChars');
  });

  it('refuses reserved nicknames, whatever the case', () => {
    expect(nicknameError('Admin')).toBe('identity.error.nicknameReserved');
    expect(nicknameError('МОДЕРАТОР')).toBe('identity.error.nicknameReserved');
    expect(nicknameError('Sokeeable')).toBe('identity.error.nicknameReserved');
    expect(nicknameError('lexiplay')).toBe('identity.error.nicknameReserved');
    expect(nicknameError('admin_olena')).toBeNull();
  });

  it('shows the nickname, else the first name, never anything else', () => {
    expect(getPublicName({ nickname: 'olena_k', firstName: 'Olena' })).toBe('olena_k');
    expect(getPublicName({ nickname: null, firstName: 'Olena' })).toBe('Olena');
    expect(getPublicName({ nickname: null, firstName: null })).toBeNull();
  });
});

import { readAuthLanding } from '../../src/utils/authLanding';

const at = (hash: string, search = '') => readAuthLanding({ hash, search });

describe('auth landing', () => {
  it('sees a confirmed email', () => {
    expect(at('#access_token=abc&expires_in=3600&type=signup')).toBe('confirmed');
  });

  it('ignores other sign-ins and ordinary addresses', () => {
    expect(at('#access_token=abc&type=recovery')).toBeNull();
    expect(at('#type=signup')).toBeNull();
    expect(at('')).toBeNull();
  });

  it('tells an expired link from other failures, in the hash or the query', () => {
    expect(at('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid')).toBe('linkExpired');
    expect(at('', '?error=access_denied&error_code=otp_expired')).toBe('linkExpired');
    expect(at('#error=server_error')).toBe('linkFailed');
    expect(at('', '?error_code=bad_jwt')).toBe('linkFailed');
  });
});

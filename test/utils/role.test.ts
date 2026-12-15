import { DEFAULT_ROLE, effectiveRole, isRole, isTeacher, parseRole, ROLES } from '../../src/utils/role';

describe('roles', () => {
  it('knows only student and teacher', () => {
    expect(ROLES).toEqual(['student', 'teacher']);
    expect(isRole('teacher')).toBe(true);
    expect(isRole('admin')).toBe(false);
    expect(isRole(null)).toBe(false);
  });

  it('reads a stored role, and nothing else', () => {
    expect(parseRole('student')).toBe('student');
    expect(parseRole('admin')).toBeNull();
    expect(parseRole(undefined)).toBeNull();
  });

  it('counts a role not chosen yet as the default, a student', () => {
    expect(DEFAULT_ROLE).toBe('student');
    expect(effectiveRole(null)).toBe('student');
    expect(effectiveRole('teacher')).toBe('teacher');
    expect(isTeacher('teacher')).toBe(true);
    expect(isTeacher('student')).toBe(false);
    expect(isTeacher(null)).toBe(false);
  });
});

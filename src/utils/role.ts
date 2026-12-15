import type { Role } from '../types/role';

export const ROLES: readonly Role[] = ['student', 'teacher'];
export const DEFAULT_ROLE: Role = 'student';

export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

/** The role a stored value stands for; null when none has been chosen (or the value isn't a role). */
export const parseRole = (value: unknown): Role | null => (isRole(value) ? value : null);

/** What the app goes by: a role not chosen yet counts as the default. */
export const effectiveRole = (role: Role | null): Role => role ?? DEFAULT_ROLE;

export const isTeacher = (role: Role | null): boolean => role === 'teacher';

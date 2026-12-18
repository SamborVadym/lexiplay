import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import type { SignUpFields } from '../types/auth';
import type { Settings } from '../types/settings';
import { DEFAULT_ROLE } from '../utils/role';

/** A fresh form: the visitor's current level, language and daily goal are already picked. */
const freshFields = ({ level, language, dailyGoal }: Settings): SignUpFields => ({
  nickname: '',
  firstName: '',
  lastName: '',
  role: DEFAULT_ROLE,
  level,
  language,
  dailyGoal,
  showOnLeaderboards: true,
});

/** The profile part of the sign-up form, as typed. */
export const useSignUpDetails = () => {
  const settings = useAppStore((state) => state.settings);
  const [fields, setFields] = useState<SignUpFields>(() => freshFields(settings));

  const change = <Field extends keyof SignUpFields>(field: Field, value: SignUpFields[Field]) =>
    setFields((current) => ({ ...current, [field]: value }));

  /** Back to a fresh form (switching between signing in and up). */
  const reset = () => setFields(freshFields(settings));

  return { fields, change, reset };
};

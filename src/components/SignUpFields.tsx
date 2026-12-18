import type { SignUpField, SignUpFields as Fields } from '../types/auth';
import { useI18n } from '../hooks/useI18n';
import { LANGUAGES, parseLanguage } from '../utils/i18n';
import { NAME_MAX, NICKNAME_MAX } from '../utils/identity';
import { LEVELS, parseLevel } from '../utils/learner';
import { DAILY_GOALS, parseDailyGoal } from '../utils/settings';
import { RolePicker } from './role/RolePicker';

type Props = {
  fields: Fields;
  onChange: <Field extends keyof Fields>(field: Field, value: Fields[Field]) => void;
  /** The field the form's error is about, and the error's id (for `aria-describedby`). */
  errorField: string | null;
  errorId: string;
  disabled: boolean;
};

const NICKNAME_HINT_ID = 'sign-up-nickname-hint';

const FIELD =
  'h-11 w-full rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';
const SELECT = `${FIELD} cursor-pointer`;
const LABEL = 'flex flex-col gap-1 font-bold';

/** The profile part of the sign-up form: nickname and names, level, language, daily goal, role and leaderboards. */
export const SignUpFields = ({ fields, onChange, errorField, errorId, disabled }: Props) => {
  const { t } = useI18n();
  const describedBy = (field: SignUpField, hint?: string) =>
    [hint, errorField === field ? errorId : null].filter(Boolean).join(' ') || undefined;
  const text = (field: SignUpField, label: string, autoComplete: string, maxLength: number, hint?: string) => (
    <label className={LABEL}>
      {label}
      <input
        type="text"
        required={field === 'nickname'}
        autoComplete={autoComplete}
        maxLength={maxLength}
        disabled={disabled}
        aria-invalid={errorField === field}
        aria-describedby={describedBy(field, hint)}
        value={fields[field]}
        onChange={(event) => onChange(field, event.target.value)}
        className={FIELD}
      />
    </label>
  );
  return (
    <>
      {text('nickname', t('identity.nickname'), 'off', NICKNAME_MAX, NICKNAME_HINT_ID)}
      <p id={NICKNAME_HINT_ID} className="-mt-1 text-sm text-slate-400">
        {t('signUp.nicknameHint')}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {text('firstName', t('signUp.firstName'), 'given-name', NAME_MAX)}
        {text('lastName', t('identity.lastName'), 'family-name', NAME_MAX)}
      </div>
      <p className="-mt-1 text-sm text-slate-400">{t('signUp.namesHint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={LABEL}>
          {t('account.level')}
          <select
            value={fields.level}
            disabled={disabled}
            onChange={(event) => onChange('level', parseLevel(event.target.value))}
            className={SELECT}
          >
            {LEVELS.map((value) => (
              <option key={value} value={value}>
                {t(`level.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL}>
          {t('profile.language')}
          <select
            value={fields.language}
            disabled={disabled}
            onChange={(event) => onChange('language', parseLanguage(event.target.value))}
            className={SELECT}
          >
            {LANGUAGES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={LABEL}>
        {t('dailyGoal.label')}
        <select
          value={fields.dailyGoal}
          disabled={disabled}
          onChange={(event) => onChange('dailyGoal', parseDailyGoal(event.target.value))}
          className={SELECT}
        >
          {DAILY_GOALS.map((goal) => (
            <option key={goal} value={goal}>
              {t(`dailyGoal.${goal}`)}
            </option>
          ))}
        </select>
      </label>
      <RolePicker legend={t('role.question')} value={fields.role} onChange={(role) => onChange('role', role)} disabled={disabled} />
      <label className="flex cursor-pointer items-start gap-3 font-normal text-slate-300">
        <input
          type="checkbox"
          checked={fields.showOnLeaderboards}
          disabled={disabled}
          onChange={(event) => onChange('showOnLeaderboards', event.target.checked)}
          className="mt-1 size-4 accent-amber-400"
        />
        {t('signUp.leaderboards')}
      </label>
      <p className="text-sm text-slate-400">{t('signUp.photoLater')}</p>
    </>
  );
};

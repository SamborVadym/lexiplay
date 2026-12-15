import type { FormEvent } from 'react';
import { useI18n } from '../../hooks/useI18n';
import type { MessageKey } from '../../types/i18n';
import { NAME_MAX, NICKNAME_MAX } from '../../utils/identity';
import { ProfileSection } from './ProfileSection';

type Field = 'firstName' | 'lastName' | 'nickname';

export type IdentityControls = {
  fields: Readonly<Record<Field, string>>;
  previewName: string | null;
  busy: boolean;
  error: MessageKey | null;
  saved: boolean;
  change: (field: Field, value: string) => void;
  save: (event: FormEvent) => void;
};

const FIELD =
  'h-11 w-full rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

/** Name (private) and nickname (public), with a preview of what other people will see. */
export const IdentitySection = ({ identity }: { identity: IdentityControls }) => {
  const { t } = useI18n();
  const input = (field: Field, label: string, autoComplete: string, maxLength: number) => (
    <label className="flex flex-col gap-1 font-bold">
      {label}
      <input
        type="text"
        autoComplete={autoComplete}
        maxLength={maxLength}
        value={identity.fields[field]}
        onChange={(event) => identity.change(field, event.target.value)}
        className={FIELD}
      />
    </label>
  );
  return (
    <ProfileSection title={t('identity.title')}>
      <form onSubmit={identity.save} className="flex flex-col gap-4" aria-label={t('identity.title')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {input('firstName', t('identity.firstName'), 'given-name', NAME_MAX)}
          {input('lastName', t('identity.lastName'), 'family-name', NAME_MAX)}
        </div>
        {input('nickname', t('identity.nickname'), 'nickname', NICKNAME_MAX)}
        <p className="text-sm text-slate-400">{t('identity.nicknameHint')}</p>
        <p className="rounded-2xl bg-slate-900 px-4 py-3 text-slate-300">
          {t('identity.preview')} <strong className="text-slate-100">{identity.previewName ?? t('identity.anonymous')}</strong>
        </p>
        <p className="text-sm text-slate-400">{t('identity.private')}</p>
        {identity.error && (
          <p role="alert" className="text-sm text-red-400">
            {t(identity.error)}
          </p>
        )}
        {identity.saved && <output className="block text-sm text-emerald-400">{t('profile.saved')}</output>}
        <button
          type="submit"
          disabled={identity.busy}
          className="btn h-11 self-start rounded-full bg-amber-400 px-6 text-slate-900 disabled:opacity-60"
        >
          {t('identity.save')}
        </button>
      </form>
    </ProfileSection>
  );
};

import type { SaveState } from '../../hooks/useProfileSync';
import { useI18n } from '../../hooks/useI18n';
import type { Language } from '../../types/i18n';
import type { EnglishLevel } from '../../types/learner';
import { LANGUAGES, parseLanguage } from '../../utils/i18n';
import { LEVELS, parseLevel } from '../../utils/learner';
import { ProfileSection } from './ProfileSection';

type Props = {
  level: EnglishLevel;
  language: Language;
  saved: SaveState;
  onLevelChange: (level: EnglishLevel) => void;
  onLanguageChange: (language: Language) => void;
};

const SELECT =
  'h-11 cursor-pointer rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

/** English level and interface language: they apply at once and are saved to the account. */
export const LearningSection = ({ level, language, saved, onLevelChange, onLanguageChange }: Props) => {
  const { t } = useI18n();
  return (
    <ProfileSection title={t('profile.learning')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 font-bold">
          {t('account.level')}
          <select value={level} onChange={(event) => onLevelChange(parseLevel(event.target.value))} className={SELECT}>
            {LEVELS.map((value) => (
              <option key={value} value={value}>
                {t(`level.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-bold">
          {t('profile.language')}
          <select value={language} onChange={(event) => onLanguageChange(parseLanguage(event.target.value))} className={SELECT}>
            {LANGUAGES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {saved === 'saved' && <output className="mt-3 block text-sm text-emerald-400">{t('profile.saved')}</output>}
      {saved === 'failed' && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {t('profile.saveFailed')}
        </p>
      )}
      {saved === null && <p className="mt-3 text-sm text-slate-400">{t('account.synced')}</p>}
    </ProfileSection>
  );
};

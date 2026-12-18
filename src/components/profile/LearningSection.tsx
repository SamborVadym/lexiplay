import { useI18n } from '../../hooks/useI18n';
import { useSettings } from '../../hooks/useSettings';
import { useAppStore } from '../../store/appStore';
import { LANGUAGES, parseLanguage } from '../../utils/i18n';
import { LEVELS, parseLevel } from '../../utils/learner';
import { DAILY_GOALS, parseDailyGoal } from '../../utils/settings';
import { ProfileSection } from './ProfileSection';

const SELECT =
  'h-11 cursor-pointer rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

/** English level, interface language and daily goal: they apply at once and are saved to the account. */
export const LearningSection = () => {
  const { t } = useI18n();
  const { settings, setLevel, setLanguage, setDailyGoal } = useSettings();
  const saved = useAppStore((state) => state.profile.saved);
  return (
    <ProfileSection title={t('profile.learning')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
        <label className="flex flex-col gap-1 font-bold">
          {t('account.level')}
          <select value={settings.level} onChange={(event) => setLevel(parseLevel(event.target.value))} className={SELECT}>
            {LEVELS.map((value) => (
              <option key={value} value={value}>
                {t(`level.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <span className="text-sm text-slate-400">{t('account.levelHint')}</span>
        </div>
        <label className="flex flex-col gap-1 font-bold">
          {t('profile.language')}
          <select value={settings.language} onChange={(event) => setLanguage(parseLanguage(event.target.value))} className={SELECT}>
            {LANGUAGES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-bold">
          {t('dailyGoal.label')}
          <select value={settings.dailyGoal} onChange={(event) => setDailyGoal(parseDailyGoal(event.target.value))} className={SELECT}>
            {DAILY_GOALS.map((goal) => (
              <option key={goal} value={goal}>
                {t(`dailyGoal.${goal}`)}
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

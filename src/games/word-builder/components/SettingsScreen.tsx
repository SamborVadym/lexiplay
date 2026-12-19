import type { Settings } from '../types/settings';
import { DURATION_OPTIONS, MIN_LENGTH_OPTIONS } from '../utils/settings';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';

type Props = {
  settings: Settings;
  onChange: (change: Partial<Settings>) => void;
  onBack: () => void;
};

const TOGGLES = [
  { key: 'animations', label: 'settings.animations', hint: 'settings.animationsHint' },
  { key: 'sound', label: 'settings.sound', hint: 'settings.soundHint' },
] as const;

export const SettingsScreen = ({ settings, onChange, onBack }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex w-full max-w-sm flex-col gap-6">
      <h2 className="text-2xl font-semibold text-slate-100">{t('settings.title')}</h2>

      <label className="flex flex-col gap-2 text-slate-300">
        {t('settings.round')}
        <select
          value={settings.durationMinutes}
          onChange={(event) => onChange({ durationMinutes: Number(event.target.value) })}
          className="rounded-lg bg-slate-800 px-4 py-2 text-slate-100 ring-1 ring-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {DURATION_OPTIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {t('minutesOption', { count: minutes })}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-2 text-slate-300">
        {t('settings.minLength')}
        <select
          value={settings.minWordLength}
          onChange={(event) => onChange({ minWordLength: Number(event.target.value) })}
          className="rounded-lg bg-slate-800 px-4 py-2 text-slate-100 ring-1 ring-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {MIN_LENGTH_OPTIONS.map((length) => (
            <option key={length} value={length}>
              {t('letters', { count: length })}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-slate-300">{t('settings.effects')}</legend>
        {TOGGLES.map(({ key, label, hint }) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-4 text-slate-100">
            <span className="flex flex-col">
              {t(label)}
              <span className="text-sm text-slate-400">{t(hint)}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={settings[key]}
              aria-checked={settings[key]}
              onChange={(event) => onChange({ [key]: event.target.checked })}
              className="h-5 w-5 shrink-0 accent-amber-400"
            />
          </label>
        ))}
      </fieldset>

      <p className="text-sm text-slate-400">{t('settings.saved')}</p>

      <Button
        type="button"
        onClick={onBack}
        className="self-start"
      >
        {t('settings.back')}
      </Button>
    </section>
  );
};

import { DURATIONS } from '../utils/settings';
import { textVariantOptions } from '../utils/text';
import { optionClassName } from '../utils/styles';
import { OptionGroup } from './OptionGroup';
import type { Duration, Settings } from '../types/settings';
import type { TextVariant } from '../types/text';
import { useI18n } from '../hooks/useI18n';

interface SettingsBarProps {
  settings: Settings;
  onSelectDuration: (duration: Duration) => void;
  onSelectVariant: (variant: TextVariant) => void;
  onToggleStopOnError: () => void;
}

export const SettingsBar = ({
  settings,
  onSelectDuration,
  onSelectVariant,
  onToggleStopOnError,
}: SettingsBarProps) => {
  const { t } = useI18n();
  const durationOptions = DURATIONS.map((duration) => ({ id: duration, label: t('unit.seconds', { count: duration }) }));
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-lg bg-slate-800 px-4 py-2">
      <OptionGroup
        label={t('settings.text')}
        options={textVariantOptions(t)}
        selected={settings.variant}
        onSelect={onSelectVariant}
      />
      <OptionGroup
        label={t('settings.time')}
        options={durationOptions}
        selected={settings.duration}
        onSelect={onSelectDuration}
      />
      <button
        type="button"
        aria-pressed={settings.stopOnError}
        title={t('settings.stopOnErrorHint')}
        className={optionClassName(settings.stopOnError)}
        onClick={onToggleStopOnError}
      >
        {t('settings.stopOnError')}
      </button>
    </div>
  );
};

import { textSizeOptions } from '../utils/appearance';
import { OptionGroup } from './OptionGroup';
import type { Appearance, TextSize } from '../types/appearance';
import { useI18n } from '../hooks/useI18n';

interface AppearanceBarProps {
  appearance: Appearance;
  onSelectTextSize: (size: TextSize) => void;
}

export const AppearanceBar = ({ appearance, onSelectTextSize }: AppearanceBarProps) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
      <OptionGroup
        label={t('settings.textSize')}
        options={textSizeOptions(t)}
        selected={appearance.textSize}
        onSelect={onSelectTextSize}
      />
    </div>
  );
};

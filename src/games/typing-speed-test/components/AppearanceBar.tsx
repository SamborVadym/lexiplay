import { TEXT_SIZES } from '../utils/appearance';
import { OptionGroup } from './OptionGroup';
import type { Appearance, TextSize } from '../types/appearance';

interface AppearanceBarProps {
  appearance: Appearance;
  onSelectTextSize: (size: TextSize) => void;
}

export const AppearanceBar = ({ appearance, onSelectTextSize }: AppearanceBarProps) => (
  <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
    <OptionGroup
      label="Text size"
      options={TEXT_SIZES}
      selected={appearance.textSize}
      onSelect={onSelectTextSize}
    />
  </div>
);

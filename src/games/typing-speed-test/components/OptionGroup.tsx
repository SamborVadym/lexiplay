import { optionClassName } from '../utils/styles';
import type { ChoiceOption } from '../types/common';

interface OptionGroupProps<T extends string | number> {
  label: string;
  options: readonly ChoiceOption<T>[];
  selected: T;
  onSelect: (id: T) => void;
}

export const OptionGroup = <T extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: OptionGroupProps<T>) => (
  <fieldset className="flex flex-wrap items-center gap-1">
    <legend className="sr-only">{label}</legend>
    {options.map((option) => (
      <button
        key={option.id}
        type="button"
        aria-pressed={option.id === selected}
        className={optionClassName(option.id === selected)}
        onClick={() => onSelect(option.id)}
      >
        {option.label}
      </button>
    ))}
  </fieldset>
);

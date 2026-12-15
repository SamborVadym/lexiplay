import { useI18n } from '../hooks/useI18n';
import type { Theme } from '../types/settings';

type Props = { theme: Theme; onToggle: () => void };

export const ThemeToggle = ({ theme, onToggle }: Props) => {
  const { t } = useI18n();
  const label = theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark');
  return (
    <button type="button" onClick={onToggle} aria-label={label} title={label} className="btn btn-icon size-11 bg-slate-800 text-xl">
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  );
};

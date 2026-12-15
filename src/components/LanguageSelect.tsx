import { useI18n } from '../hooks/useI18n';
import type { Language } from '../types/i18n';
import { LANGUAGES, parseLanguage } from '../utils/i18n';

type Props = { onChange: (language: Language) => void };

export const LanguageSelect = ({ onChange }: Props) => {
  const { language, t } = useI18n();
  return (
    <select
      aria-label={t('header.language')}
      value={language}
      onChange={(event) => onChange(parseLanguage(event.target.value))}
      className="h-11 cursor-pointer rounded-full bg-slate-800 px-4 font-bold text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
    >
      {LANGUAGES.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
};

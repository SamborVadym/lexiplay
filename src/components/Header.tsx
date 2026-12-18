import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import type { Language } from '../types/i18n';
import type { Theme } from '../types/settings';
import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';

type Props = {
  theme: Theme;
  onToggleTheme: () => void;
  onLanguageChange: (language: Language) => void;
  /** The account button, when sign-in is available. */
  account?: ReactNode;
};

export const Header = ({ theme, onToggleTheme, onLanguageChange, account }: Props) => {
  const { t } = useI18n();
  return (
    // Full width and opaque, so cards (and their borders) never show beside or behind it while scrolling.
    <header className="sticky top-0 z-30 bg-slate-900 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-5 py-4">
        <Link
          to="/"
          translate="no"
          aria-label={t('header.home')}
          className="rounded-xl text-2xl font-extrabold tracking-tight text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
        >
          So<span className="text-amber-400">kee</span>able
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle onChange={onLanguageChange} />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          {account}
        </div>
      </div>
    </header>
  );
};

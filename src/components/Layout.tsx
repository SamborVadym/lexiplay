import { Suspense, type ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import type { Language } from '../types/i18n';
import type { Theme } from '../types/settings';
import { Footer } from './Footer';
import { Header } from './Header';
import { PageErrorBoundary } from './PageErrorBoundary';

type Props = {
  theme: Theme;
  onToggleTheme: () => void;
  onLanguageChange: (language: Language) => void;
  /** The account button, when sign-in is available. */
  account?: ReactNode;
};

/** The frame of every page: header with the language and theme switches, the page, footer. */
export const Layout = ({ theme, onToggleTheme, onLanguageChange, account }: Props) => {
  const { t } = useI18n();
  return (
  <div className="flex min-h-dvh flex-col bg-slate-900 text-slate-100">
    <Header theme={theme} onToggleTheme={onToggleTheme} onLanguageChange={onLanguageChange} account={account} />
    <div className="flex flex-1 flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 pb-[env(safe-area-inset-bottom)]">
        <main className="flex flex-1 flex-col gap-10">
          <PageErrorBoundary>
            <Suspense fallback={<p className="text-slate-400">{t('game.loading')}</p>}>
              <Outlet />
            </Suspense>
          </PageErrorBoundary>
        </main>
        <Footer />
      </div>
    </div>
  </div>  );
};

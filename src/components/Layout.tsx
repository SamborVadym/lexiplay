import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import type { Language } from '../types/i18n';
import type { Theme } from '../types/settings';
import { Footer } from './Footer';
import { Header } from './Header';

type Props = {
  theme: Theme;
  onToggleTheme: () => void;
  onLanguageChange: (language: Language) => void;
  /** The account button, when sign-in is available. */
  account?: ReactNode;
};

/** The frame of every page: header with the language and theme switches, the page, footer. */
export const Layout = ({ theme, onToggleTheme, onLanguageChange, account }: Props) => (
  <div className="min-h-dvh bg-slate-900 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-slate-100">
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-5 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <Header theme={theme} onToggleTheme={onToggleTheme} onLanguageChange={onLanguageChange} account={account} />
      <main className="flex flex-1 flex-col gap-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  </div>
);

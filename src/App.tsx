import { Footer } from './components/Footer';
import { GamesSection } from './components/GamesSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LanguageContext } from './hooks/useI18n';
import { useSettings } from './hooks/useSettings';

export const App = () => {
  const { settings, toggleTheme, setLanguage } = useSettings();
  return (
    <LanguageContext.Provider value={settings.language}>
      <div className="min-h-dvh bg-slate-900 pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-slate-100">
        <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-5 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          <Header theme={settings.theme} onToggleTheme={toggleTheme} onLanguageChange={setLanguage} />
          <main className="flex flex-1 flex-col gap-10">
            <Hero />
            <GamesSection />
          </main>
          <Footer />
        </div>
      </div>
    </LanguageContext.Provider>
  );
};

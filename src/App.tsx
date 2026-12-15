import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { GAMES } from './data/games';
import { LanguageContext } from './hooks/useI18n';
import { useSettings } from './hooks/useSettings';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

/** Needs a router around it (`BrowserRouter` in `main.tsx`, `MemoryRouter` in tests). */
export const App = () => {
  const { settings, toggleTheme, setLanguage } = useSettings();
  return (
    <LanguageContext.Provider value={settings.language}>
      <Routes>
        <Route element={<Layout theme={settings.theme} onToggleTheme={toggleTheme} onLanguageChange={setLanguage} />}>
          <Route index element={<HomePage />} />
          {GAMES.map((game) => (
            <Route key={game.id} path={game.path} element={<GamePage game={game} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </LanguageContext.Provider>
  );
};

import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthLanding } from './types/auth';
import { Route, Routes } from 'react-router';
import { AccountButton } from './components/AccountButton';
import { AccountDialog } from './components/AccountDialog';
import { AuthLandingDialog } from './components/AuthLandingDialog';
import { Layout } from './components/Layout';
import { SignInDialog } from './components/SignInDialog';
import { GAMES } from './data/games';
import { useApp } from './hooks/useApp';
import { LanguageContext } from './hooks/useI18n';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

/** `client` is null where Supabase isn't configured: the site then works as before, without sign-in. */
type Props = { client?: SupabaseClient | null; google?: boolean; landing?: AuthLanding | null };

/** Needs a router around it (`BrowserRouter` in `main.tsx`, `MemoryRouter` in tests). */
export const App = ({ client = null, google = false, landing = null }: Props) => {
  const app = useApp(client, landing);
  const account = client && (
    <AccountButton
      status={app.status}
      account={app.account}
      avatarUrl={app.avatar.url}
      onSignIn={app.openSignIn}
      onOpenAccount={app.openAccount}
    />
  );
  return (
    <LanguageContext.Provider value={app.settings.language}>
      <Routes>
        <Route
          element={
            <Layout
              theme={app.settings.theme}
              onToggleTheme={app.toggleTheme}
              onLanguageChange={app.setLanguage}
              account={account}
            />
          }
        >
          <Route index element={<HomePage />} />
          {GAMES.map((game) => (
            <Route key={game.id} path={game.path} element={<GamePage game={game} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      {client && app.dialog === 'signIn' && <SignInDialog client={client} google={google} onClose={app.closeDialog} />}
      {app.dialog === 'landing' && app.landing && (
        <AuthLandingDialog landing={app.landing} onSignIn={app.openSignIn} onClose={app.closeDialog} />
      )}
      {app.dialog === 'account' && app.account && (
        <AccountDialog
          account={app.account}
          avatar={{ ...app.avatar, remove: () => void app.avatar.remove() }}
          level={app.settings.level}
          onLevelChange={app.setLevel}
          onSignOut={() => void app.signOut()}
          onClose={app.closeDialog}
        />
      )}
    </LanguageContext.Provider>
  );
};

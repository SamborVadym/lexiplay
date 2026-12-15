import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthLanding } from './types/auth';
import { Route, Routes } from 'react-router';
import { AccountButton } from './components/AccountButton';
import { AuthLandingDialog } from './components/AuthLandingDialog';
import { Layout } from './components/Layout';
import { SignInDialog } from './components/SignInDialog';
import { GAMES } from './data/games';
import { useApp } from './hooks/useApp';
import { LanguageContext } from './hooks/useI18n';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { getPublicName } from './utils/identity';

/** `client` is null where Supabase isn't configured: the site then works as before, without sign-in. */
type Props = { client?: SupabaseClient | null; google?: boolean; landing?: AuthLanding | null };

/** Needs a router around it (`BrowserRouter` in `main.tsx`, `MemoryRouter` in tests). */
export const App = ({ client = null, google = false, landing = null }: Props) => {
  const app = useApp(client, landing);
  const name = (app.identity.identity && getPublicName(app.identity.identity)) ?? app.account?.email ?? '';
  const account = client && (
    <AccountButton
      status={app.status}
      account={app.account}
      avatarUrl={app.avatar.url}
      name={name}
      onSignIn={app.openSignIn}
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
          <Route
            path="profile"
            element={
              <ProfilePage
                client={client}
                status={app.status}
                account={app.account}
                avatar={{ ...app.avatar, remove: () => void app.avatar.remove() }}
                identity={app.identity}
                name={name}
                settings={app.settings}
                saved={app.saved}
                onLevelChange={app.setLevel}
                onLanguageChange={app.setLanguage}
                onSignIn={app.openSignIn}
                onSignOut={() => void app.signOut()}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      {client && app.dialog === 'signIn' && <SignInDialog client={client} google={google} onClose={app.closeDialog} />}
      {app.dialog === 'landing' && app.landing && (
        <AuthLandingDialog landing={app.landing} onSignIn={app.openSignIn} onClose={app.closeDialog} />
      )}
    </LanguageContext.Provider>
  );
};

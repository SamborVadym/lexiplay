import type { SupabaseClient } from '@supabase/supabase-js';
import { AccountSection } from '../components/profile/AccountSection';
import { IdentitySection, type IdentityControls } from '../components/profile/IdentitySection';
import { LearningSection } from '../components/profile/LearningSection';
import { PhotoSection, type AvatarControls } from '../components/profile/PhotoSection';
import { useI18n } from '../hooks/useI18n';
import type { SaveState } from '../hooks/useProfileSync';
import type { Account, AuthStatus } from '../types/auth';
import type { Language } from '../types/i18n';
import type { Settings } from '../types/settings';
import type { EnglishLevel } from '../types/learner';

type Props = {
  client: SupabaseClient | null;
  status: AuthStatus;
  account: Account | null;
  avatar: AvatarControls;
  identity: IdentityControls;
  /** For the initials when there is no photo: the public name, else the email. */
  name: string;
  settings: Settings;
  saved: SaveState;
  onLevelChange: (level: EnglishLevel) => void;
  onLanguageChange: (language: Language) => void;
  onSignIn: () => void;
  onSignOut: () => void;
};

/** Everything about the signed-in person in one place, one section per topic. */
export const ProfilePage = ({ client, status, account, avatar, identity, name, settings, saved, onLevelChange, onLanguageChange, onSignIn, onSignOut }: Props) => {
  const { t } = useI18n();
  const heading = <h1 className="text-3xl font-extrabold text-slate-100">{t('profile.title')}</h1>;
  if (!client) {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        {heading}
        <p className="text-slate-300">{t('profile.unavailable')}</p>
      </div>
    );
  }
  if (status === 'loading') return <div className="py-10">{heading}</div>;
  if (status !== 'signedIn' || !account) {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        {heading}
        <p className="text-slate-300">{t('profile.signedOut')}</p>
        <button type="button" onClick={onSignIn} className="btn btn-primary rounded-2xl px-6 py-3">
          {t('account.signIn')}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5 py-6">
      {heading}
      <PhotoSection avatar={avatar} name={name} />
      <IdentitySection identity={identity} />
      <LearningSection
        level={settings.level}
        language={settings.language}
        saved={saved}
        onLevelChange={onLevelChange}
        onLanguageChange={onLanguageChange}
      />
      <AccountSection client={client} account={account} onSignOut={onSignOut} />
    </div>
  );
};

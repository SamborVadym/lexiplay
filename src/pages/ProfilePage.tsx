import { AccountSection } from '../components/profile/AccountSection';
import { IdentitySection } from '../components/profile/IdentitySection';
import { LearningSection } from '../components/profile/LearningSection';
import { PhotoSection } from '../components/profile/PhotoSection';
import { RoleSection } from '../components/profile/RoleSection';
import { useAccount } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { useSupabase } from '../hooks/useSupabase';
import { useAppStore } from '../store/appStore';

/** Everything about the signed-in person in one place, one section per topic. */
export const ProfilePage = () => {
  const { t } = useI18n();
  const client = useSupabase();
  const { status, account } = useAccount();
  const profileLoaded = useAppStore((state) => state.profile.loaded);
  const openDialog = useAppStore((state) => state.openDialog);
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
        <button type="button" onClick={() => openDialog('signIn')} className="btn btn-primary rounded-2xl px-6 py-3">
          {t('account.signIn')}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5 py-6">
      {heading}
      <PhotoSection />
      {/* The form starts from the saved values, so it waits until the profile has been read. */}
      {profileLoaded && <IdentitySection />}
      <LearningSection />
      {profileLoaded && <RoleSection />}
      <AccountSection client={client} account={account} />
    </div>
  );
};

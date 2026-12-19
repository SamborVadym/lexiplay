import type { SupabaseClient } from '../../types/supabase';
import { Button } from '../Button';
import { useAccountData } from '../../hooks/useAccountData';
import { useI18n } from '../../hooks/useI18n';
import type { Account } from '../../types/auth';
import { ProfileSection } from './ProfileSection';
import { Alert } from '../Alert';

type Props = { client: SupabaseClient; account: Account };

/** Who sees the person, downloading their data, and deleting their results or account. */
export const DataSection = ({ client, account }: Props) => {
  const { t } = useI18n();
  const data = useAccountData(client, account);
  const failed = data.notice === 'exportFailed' || data.notice === 'reportFailed' || data.notice === 'deleteFailed' || data.notice === 'saveFailed';
  return (
    <ProfileSection title={t('data.title')}>
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-bold">{t('data.visibility')}</legend>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={data.showOnLeaderboards}
              disabled={data.busy}
              aria-describedby="leaderboards-hint"
              onChange={() => void data.toggleLeaderboards()}
              className="mt-1 h-4 w-4"
            />
            <span>{t('data.leaderboards')}</span>
          </label>
          <span id="leaderboards-hint" className="-mt-1 ml-7 text-sm text-slate-400">
            {t('data.leaderboardsHint')}
          </span>
          {data.publicFirstName !== null && (
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={data.publicFirstName} disabled={data.busy} onChange={() => void data.togglePublicFirstName()} className="mt-1 h-4 w-4" />
              <span>{t('data.publicFirstName')}</span>
            </label>
          )}
        </fieldset>

        <div className="flex flex-col items-start gap-1">
          <Button variant="quiet" disabled={data.busy} onClick={() => void data.downloadReport()}>
            {t('data.report')}
          </Button>
          <span className="text-sm text-slate-400">{t('data.reportHint')}</span>
        </div>

        <div className="flex flex-col items-start gap-1">
          <Button variant="quiet" disabled={data.busy} onClick={() => void data.download()}>
            {t('data.download')}
          </Button>
          <span className="text-sm text-slate-400">{t('data.downloadHint')}</span>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="danger-soft" disabled={data.busy} onClick={() => data.askDelete('results')}>
            {t('data.deleteResults')}
          </Button>
          <Button variant="danger-soft" disabled={data.busy} onClick={() => data.askDelete('account')}>
            {t('data.deleteAccount')}
          </Button>
        </div>

        {data.confirm && (
          <div role="alertdialog" aria-labelledby="data-confirm" className="flex flex-col gap-3 rounded-2xl bg-rose-500/10 p-4 ring-1 ring-rose-500/40">
            <p id="data-confirm" className="text-rose-200">
              {t(`data.confirm.${data.confirm}`)}
            </p>
            <div className="flex gap-3">
              <Button variant="danger" disabled={data.busy} onClick={() => void data.confirmDelete()}>
                {t('data.confirm.yes')}
              </Button>
              <Button variant="quiet" onClick={data.cancelDelete}>
                {t('data.confirm.no')}
              </Button>
            </div>
          </div>
        )}

        {data.busy && <output className="text-slate-400">{t('data.busy')}</output>}
        {data.notice &&
          (failed ? (
            <Alert>
              {t(`data.notice.${data.notice}`)}
            </Alert>
          ) : (
            <output className="text-emerald-400">{t(`data.notice.${data.notice}`)}</output>
          ))}
      </div>
    </ProfileSection>
  );
};

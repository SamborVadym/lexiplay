import type { SupabaseClient } from '@supabase/supabase-js';
import { useState } from 'react';
import { deleteMyAccount, deleteMyResults, exportData } from '../lib/accountData';
import { savePreferences, saveShowOnLeaderboards } from '../lib/profiles';
import { makeReportPdf } from '../lib/reportPdf';
import { useAppStore } from '../store/appStore';
import type { Account } from '../types/auth';
import type { DataConfirm, DataNotice } from '../types/accountData';
import { downloadBlob, downloadJson, exportFileName } from '../utils/accountData';
import { buildReport, reportFileName } from '../utils/dataReport';
import { useSignOut } from './useAuth';
import { useI18n } from './useI18n';

/**
 * The "Your data" section: who sees you (leaderboards, first name), downloading everything (JSON) or a readable report
 * (PDF, in the interface language), deleting your results and deleting the account. A deletion needs a second click; after deleting the account the person is signed out.
 */
export const useAccountData = (client: SupabaseClient, account: Account, now: () => Date = () => new Date()) => {
  const signOut = useSignOut();
  const { language, t } = useI18n();
  const profile = useAppStore((state) => state.profile);
  const setShow = useAppStore((state) => state.setShowOnLeaderboards);
  const setPreferences = useAppStore((state) => state.setPreferences);
  const setRounds = useAppStore((state) => state.setRounds);
  const setTests = useAppStore((state) => state.setTests);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<DataNotice>(null);
  const [confirm, setConfirm] = useState<DataConfirm>(null);
  const preferences = profile.preferences;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setNotice(null);
    await action();
    setBusy(false);
  };

  const toggleLeaderboards = () =>
    run(async () => {
      const show = !profile.showOnLeaderboards;
      if (await saveShowOnLeaderboards(client, account.id, show)) setShow(account.id, show);
      else setNotice('saveFailed');
    });

  const togglePublicFirstName = () =>
    run(async () => {
      if (!preferences) return;
      const next = { ...preferences, publicFirstName: preferences['publicFirstName'] !== true };
      if (await savePreferences(client, account.id, next)) setPreferences(account.id, next);
      else setNotice('saveFailed');
    });

  const download = () =>
    run(async () => {
      const data = await exportData(client, account, now());
      if (!data) {
        setNotice('exportFailed');
        return;
      }
      downloadJson(exportFileName(now()), data);
      setNotice('exported');
    });

  const downloadReport = () =>
    run(async () => {
      const data = await exportData(client, account, now());
      if (!data) {
        setNotice('exportFailed');
        return;
      }
      try {
        downloadBlob(reportFileName(now()), await makeReportPdf(buildReport(data), t, language));
        setNotice('exported');
      } catch {
        setNotice('reportFailed');
      }
    });

  const confirmDelete = () =>
    run(async () => {
      const what = confirm;
      setConfirm(null);
      if (what === 'results') {
        if (!(await deleteMyResults(client))) {
          setNotice('deleteFailed');
          return;
        }
        setRounds([]);
        setTests([]);
        setNotice('resultsDeleted');
      } else if (what === 'account') {
        if (await deleteMyAccount(client, account.id)) await signOut();
        else setNotice('deleteFailed');
      }
    });

  return {
    busy,
    notice,
    confirm,
    showOnLeaderboards: profile.showOnLeaderboards,
    /** null until the preferences are loaded (or the column isn't there yet): the switch is then left out. */
    publicFirstName: preferences ? preferences['publicFirstName'] === true : null,
    toggleLeaderboards,
    togglePublicFirstName,
    download,
    downloadReport,
    askDelete: (what: Exclude<DataConfirm, null>) => {
      setNotice(null);
      setConfirm(what);
    },
    cancelDelete: () => setConfirm(null),
    confirmDelete,
  };
};

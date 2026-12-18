import { useDuelInvite } from '../hooks/useDuelInvite';
import { useI18n } from '../hooks/useI18n';
import type { DuelView } from '../types/duel';

/** Sharing a duel's link: chat apps, and "Copy link". The message names who challenges, never the word. */
export const DuelInvite = ({ duel }: { duel: DuelView }) => {
  const { t } = useI18n();
  const invite = useDuelInvite(duel);
  return (
    <div className="flex w-full flex-col gap-3 rounded-xl bg-slate-800/60 p-4 text-left" data-testid="duel-invite">
      <p className="font-semibold text-slate-100">{t('duel.inviteTitle')}</p>
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        {t('duel.linkLabel')}
        <input readOnly value={invite.url} onFocus={(event) => event.target.select()} className="rounded-lg bg-slate-900 px-2 py-1 text-slate-100" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={invite.copy} className="btn btn-primary rounded-lg px-4 py-2">
          {t('duel.copy')}
        </button>
        {invite.links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="btn btn-secondary rounded-lg px-4 py-2"
          >
            {link.label}
          </a>
        ))}
      </div>
      {invite.copied && (
        <output className={invite.copied === 'copied' ? 'text-emerald-400' : 'text-rose-400'}>
          {invite.copied === 'copied' ? t('duel.copied') : t('duel.copyFailed')}
        </output>
      )}
    </div>
  );
};

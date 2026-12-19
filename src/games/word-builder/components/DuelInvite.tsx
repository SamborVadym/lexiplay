import { useDuelInvite } from '../hooks/useDuelInvite';
import { useI18n } from '../hooks/useI18n';
import type { DuelView } from '../types/duel';
import { Button } from '../../../components/Button';
import { buttonClass } from '../../../utils/buttonClass';
import { TextInput } from '../../../components/Field';
import { cardClass } from '../../../utils/cardClass';

/** Sharing a duel's link: chat apps, and "Copy link". The message names who challenges, never the word. */
export const DuelInvite = ({ duel }: { duel: DuelView }) => {
  const { t } = useI18n();
  const invite = useDuelInvite(duel);
  return (
    <div className={`${cardClass('note')} flex w-full flex-col gap-3 text-left`} data-testid="duel-invite">
      <p className="font-semibold text-slate-100">{t('duel.inviteTitle')}</p>
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        {t('duel.linkLabel')}
        <TextInput readOnly value={invite.url} onFocus={(event) => event.target.select()} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={invite.copy}>
          {t('duel.copy')}
        </Button>
        {invite.links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className={buttonClass({ variant: 'secondary' })}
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

import { useState } from 'react';
import type { DuelView } from '../types/duel';
import { copyText } from '../utils/share';
import { duelInvite, duelShareLinks, duelUrl } from '../utils/duel';
import { useI18n } from './useI18n';

/** The invitation of a duel: its link, the message (who challenges, never the word), chat links and "Copy link". */
export const useDuelInvite = (duel: DuelView) => {
  const { t } = useI18n();
  const url = duelUrl(duel.id);
  const message = duelInvite(duel.creator.name, t);
  const [copied, setCopied] = useState<'copied' | 'failed' | null>(null);
  return {
    url,
    links: duelShareLinks(url, message),
    copied,
    copy: () => void copyText(`${message}\n${url}`).then((outcome) => setCopied(outcome === 'copied' ? 'copied' : 'failed')),
  };
};

import type { MouseEvent } from 'react';
import { useDialog } from '../hooks/useDialog';
import type { Translate } from '../types/i18n';
import type { ShareLink, ShareStatus } from '../types/share';
import { useI18n } from '../hooks/useI18n';

type Props = {
  links: readonly ShareLink[];
  copyStatus: ShareStatus;
  /** How opening a network went: the text is copied first, and the network opens only if that worked. */
  linkStatus: ShareStatus;
  imageStatus: ShareStatus;
  saveStatus: ShareStatus;
  /** A phone: the picture goes through the share sheet (and can be saved too). Elsewhere it is only downloaded. */
  phone: boolean;
  onFollow: (link: ShareLink, event: MouseEvent) => void;
  onCopy: () => void;
  onShareImage: () => void;
  onSaveImage: () => void;
  onClose: () => void;
};

// bg-slate-700: the dialog itself is slate-800, so the default secondary look would vanish into it.
const option = 'btn btn-secondary flex-col rounded-lg bg-slate-700 px-4 py-2';

const messageFor = (t: Translate, copy: ShareStatus, link: ShareStatus, image: ShareStatus, save: ShareStatus): string => {
  if (link === 'copied') return t('share.linkCopied');
  if (link === 'failed') return t('share.linkFailed');
  if (link === 'blocked') return t('share.linkBlocked');
  if (copy === 'copied') return t('share.copied');
  if (image === 'downloaded' || save === 'downloaded') return t('share.imageSaved');
  if (copy === 'failed' || image === 'failed' || save === 'failed') return t('share.deviceFailed');
  return '';
};

/** A modal menu of ways to share the result: network links (they open in a new tab), copy, and a picture for stories. */
export const ShareDialog = ({ links, copyStatus, linkStatus, imageStatus, saveStatus, phone, onFollow, onCopy, onShareImage, onSaveImage, onClose }: Props) => {
  const { t } = useI18n();
  const dialog = useDialog(onClose);
  return (
    <dialog
      ref={dialog.dialogRef}
      aria-labelledby="share-title"
      onCancel={dialog.handleCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-slate-800 p-6 text-center shadow-xl ring-1 ring-slate-700 backdrop:bg-slate-950/70"
    >
      <h2 id="share-title" className="text-xl font-bold text-slate-100">
        {t('share.title')}
      </h2>
      <p className="mt-1 text-sm text-slate-400">{t('share.subtitle')}</p>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {links.map((link) => (
          <li key={link.id} className="contents">
            <a
              href={link.href}
              {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onClick={(event) => onFollow(link, event)}
              className={option}
            >
              {link.label}
            </a>
          </li>
        ))}
        <li className="contents">
          <button type="button" onClick={onCopy} className={option}>
            {t('share.copyText')}
          </button>
        </li>
        {phone && (
          <li className="contents">
            <button type="button" onClick={onShareImage} className={option}>
              {t('share.shareImage')}
            </button>
          </li>
        )}
        <li className="contents">
          <button type="button" onClick={onSaveImage} className={option}>
            {phone ? t('share.saveImage') : t('share.downloadImage')}
          </button>
        </li>
      </ul>
      <p className="mt-2 text-xs text-slate-400">
        {t('share.hint')}
        {phone ? t('share.hintStories') : ''}
      </p>
      <output className="mt-2 block min-h-6 text-slate-300">{messageFor(t, copyStatus, linkStatus, imageStatus, saveStatus)}</output>
      <button ref={dialog.cancelRef} type="button" onClick={onClose} className="btn btn-primary mt-3 rounded-lg px-6 py-2">
        {t('share.close')}
      </button>
    </dialog>
  );
};

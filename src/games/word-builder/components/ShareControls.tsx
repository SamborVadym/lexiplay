import { useShareMenu } from '../hooks/useShareMenu';
import type { ShareContent } from '../types/share';
import { ShareDialog } from './ShareDialog';
import { useI18n } from '../hooks/useI18n';

type Props = { content: ShareContent; buttonClass: string };

/** The Share button of the results, with its menu. */
export const ShareControls = ({ content, buttonClass }: Props) => {
  const { t } = useI18n();
  const share = useShareMenu(content);
  return (
    <>
      <button type="button" onClick={share.onShare} className={`${buttonClass} btn-secondary`}>
        {t('share.button')}
      </button>
      {share.sheetFirst && (
        <button type="button" onClick={share.openMenu} className="btn rounded-lg px-3 py-2 text-slate-300 underline">
          {t('share.other')}
        </button>
      )}
      <output className="w-full min-h-6 text-slate-300">{share.nativeStatus === 'copied' ? t('share.copied') : share.nativeStatus === 'failed' ? t('share.failed') : ''}</output>
      {share.open && (
        <ShareDialog
          links={share.links}
          copyStatus={share.copyStatus}
          linkStatus={share.linkStatus}
          imageStatus={share.imageStatus}
          saveStatus={share.saveStatus}
          phone={share.sheetFirst}
          onFollow={share.followLink}
          onCopy={share.copy}
          onShareImage={share.shareImage}
          onSaveImage={share.saveImage}
          onClose={share.closeMenu}
        />
      )}
    </>
  );
};

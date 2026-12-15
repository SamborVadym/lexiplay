import { useRef, useState } from 'react';
import type { ShareContent, ShareLink } from '../types/share';
import { copyText, copyThenOpen, prefersShareSheet, shareLinks, shareResult, shareText } from '../utils/share';
import { renderCard, saveCard, shareCard } from '../utils/shareCard';
import { useI18n } from './useI18n';
import { useShare } from './useShare';

/**
 * The Share button and its menu. On a phone the button opens the system share sheet and the menu ("other ways") is one
 * tap away; elsewhere the button opens the menu: links for the networks, copy, and the story image.
 */
export const useShareMenu = (content: ShareContent) => {
  const [sheet] = useState(() => prefersShareSheet());
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const text = shareText(content, t);
  const native = useShare(() => shareResult(text));
  const copy = useShare(() => copyText(text));
  // The story picture is drawn when the menu opens, so a tap on "Share as image" can open the share sheet at once:
  // browsers only allow it shortly after a tap, and drawing a 1080x1920 picture takes a moment on a slow phone.
  const picture = useRef<Promise<Blob> | null>(null);
  const image = useShare(() => shareCard(content, { t, render: () => picture.current ?? renderCard(content, undefined, t) }));
  const save = useShare(() => saveCard(content, { render: () => picture.current ?? renderCard(content, undefined, t) }));
  const link = useShare();

  const openMenu = () => {
    picture.current = renderCard(content, undefined, t);
    picture.current.catch(() => undefined); // a failure is reported when the player asks for the picture
    setOpen(true);
  };

  return {
    sheetFirst: sheet,
    open,
    openMenu,
    closeMenu: () => setOpen(false),
    /**
     * A click on a network link: one flow for every network (`copyThenOpen`). The text is copied first, the network opens
     * only if that worked, and the menu stays open so the note ("Result copied. Paste it ...") can be read.
     */
    followLink: ({ href, newTab }: ShareLink, event: { preventDefault: () => void }) => {
      event.preventDefault();
      void link.run(() => copyThenOpen(href, newTab, text));
    },
    linkStatus: link.status,
    /** The main button: the share sheet on a phone, the menu elsewhere. */
    onShare: () => (sheet ? void native.run() : openMenu()),
    links: shareLinks(content, t),
    nativeStatus: native.status,
    copy: () => void copy.run(),
    copyStatus: copy.status,
    shareImage: () => void image.run(),
    imageStatus: image.status,
    saveImage: () => void save.run(),
    saveStatus: save.status,
  };
};

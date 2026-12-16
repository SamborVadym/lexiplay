import type { CardLayout, CardOp, ShareContent, ShareOutcome, ShareSection, ShareTarget } from '../types/share';
import type { Translate } from '../types/i18n';
import { defaultTranslate } from './i18n';
import { isAbort, SHARE_TITLE, SHARE_URL_DISPLAY, shareSections, shareText } from './share';

/** The size of an Instagram or Facebook story. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
const MARGIN = 80;
const TEXT_WIDTH = CARD_WIDTH - 2 * MARGIN;
/** Space between one line of the result and the next, as a share of the text size, and between the last two lines in pixels. */
const LINE_HEIGHT = 1.3;
const GAP = 28;

const SLATE_900 = '#0f172a';
const SLATE_100 = '#f1f5f9';
const AMBER = '#fbbf24';
const EMERALD = '#34d399';

/** Big, bold text, so the card still reads as a small thumbnail (a share sheet or a chat shows it tiny). */
const STYLES: Record<ShareSection['kind'], { size: number; fill: string }> = {
  title: { size: 112, fill: AMBER },
  word: { size: 96, fill: SLATE_100 },
  streak: { size: 68, fill: AMBER },
  place: { size: 68, fill: AMBER },
  found: { size: 80, fill: EMERALD },
  link: { size: 52, fill: SLATE_100 },
};

/**
 * Draws nothing: it says where everything goes. The card says exactly what the shared text says, line for line (the
 * link without "https://"), stacked in the middle, where a square crop of the card still shows all of it.
 */
export const cardLayout = (content: ShareContent, t: Translate = defaultTranslate): CardLayout => {
  const sections = shareSections(content, SHARE_URL_DISPLAY, t);
  const lines = sections.map((section) => ({ ...section, ...STYLES[section.kind] }));
  const heights = lines.map(({ size }) => Math.round(size * LINE_HEIGHT) + GAP);
  const total = heights.reduce((sum, height) => sum + height, 0) - GAP;
  let y = Math.round((CARD_HEIGHT - total) / 2);
  const ops: CardOp[] = lines.map((line, index) => {
    const top = y;
    y += heights[index] as number;
    return { kind: 'text', text: line.text, x: CARD_WIDTH / 2, y: top + Math.round(line.size * 0.95), size: line.size, weight: 700, fill: line.fill, maxWidth: TEXT_WIDTH };
  });
  return { width: CARD_WIDTH, height: CARD_HEIGHT, background: SLATE_900, ops };
};

/** The parts of a 2D canvas context that the card uses. */
export type CardContext = {
  fillStyle: string | CanvasGradient | CanvasPattern;
  font: string;
  textAlign: CanvasTextAlign;
  fillRect: (x: number, y: number, width: number, height: number) => void;
  fillText: (text: string, x: number, y: number, maxWidth?: number) => void;
  beginPath: () => void;
  fill: () => void;
  roundRect?: (x: number, y: number, width: number, height: number, radii: number) => void;
  rect: (x: number, y: number, width: number, height: number) => void;
};

/** Paints a layout on a canvas context. */
export const drawCard = (context: CardContext, layout: CardLayout): void => {
  context.fillStyle = layout.background;
  context.fillRect(0, 0, layout.width, layout.height);
  for (const op of layout.ops) {
    context.fillStyle = op.fill;
    if (op.kind === 'rect') {
      context.beginPath();
      if (context.roundRect) context.roundRect(op.x, op.y, op.width, op.height, op.radius);
      else context.rect(op.x, op.y, op.width, op.height);
      context.fill();
    } else {
      context.font = `${op.weight} ${op.size}px Arial, Helvetica, sans-serif`;
      context.textAlign = 'center';
      // maxWidth squeezes a line that is too wide instead of letting it run off the card.
      context.fillText(op.text, op.x, op.y, op.maxWidth);
    }
  }
};

type CanvasLike = {
  width: number;
  height: number;
  getContext: (type: '2d') => CardContext | null;
  toBlob: (callback: (blob: Blob | null) => void, type: string) => void;
};

/** Renders the card as a PNG. Rejects when the browser can't make one. */
export const renderCard = (
  content: ShareContent,
  createCanvas: () => CanvasLike = () => document.createElement('canvas') as unknown as CanvasLike,
  t: Translate = defaultTranslate,
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const canvas = createCanvas();
    const layout = cardLayout(content, t);
    canvas.width = layout.width;
    canvas.height = layout.height;
    const context = canvas.getContext('2d');
    if (context === null) {
      reject(new Error('No canvas'));
      return;
    }
    drawCard(context, layout);
    canvas.toBlob((blob) => (blob === null ? reject(new Error('No image')) : resolve(blob)), 'image/png');
  });

export const CARD_FILE_NAME = 'word-builder.png';

/** Saves the image as a file download. */
export const downloadBlob = (blob: Blob, doc: Document = document, urls: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'> = URL): void => {
  const href = urls.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = href;
  link.download = CARD_FILE_NAME;
  doc.body.append(link);
  link.click();
  link.remove();
  urls.revokeObjectURL(href);
};

type ImageDeps = {
  target?: ShareTarget;
  download?: (blob: Blob) => void;
  createFile?: (blob: Blob) => File;
  /** Sent along with the picture, for apps that take text too. */
  text?: string;
};

const toFile = (blob: Blob): File => new File([blob], CARD_FILE_NAME, { type: 'image/png' });

/**
 * Shares the card as a picture through the share sheet where the browser can share files (so Instagram Stories,
 * Messenger and so on are offered), with the same text as the text share; as a download everywhere else.
 */
export const shareImage = async (
  blob: Blob,
  { target = typeof navigator === 'undefined' ? {} : navigator, download = downloadBlob, createFile = toFile, text }: ImageDeps = {},
): Promise<ShareOutcome> => {
  try {
    const files = [createFile(blob)];
    if (typeof target.share === 'function' && target.canShare?.({ files }) === true) {
      try {
        await target.share({ title: SHARE_TITLE, ...(text === undefined ? {} : { text }), files });
        return 'shared';
      } catch (error) {
        if (isAbort(error)) return 'cancelled';
      }
    }
    download(blob);
    return 'downloaded';
  } catch {
    return 'failed';
  }
};

type CardDeps = ImageDeps & { render?: (content: ShareContent) => Promise<Blob>; t?: Translate };

/** Makes the card and shares it (the same text goes along); any failure (no canvas, no download) is "failed". */
export const shareCard = async (content: ShareContent, deps: CardDeps = {}): Promise<ShareOutcome> => {
  try {
    return await shareImage(await (deps.render ?? renderCard)(content), { text: shareText(content, deps.t), ...deps });
  } catch {
    return 'failed';
  }
};

/** Makes the card and saves it as a file, with no share sheet. */
export const saveCard = async (content: ShareContent, deps: Pick<CardDeps, 'render' | 'download'> = {}): Promise<ShareOutcome> => {
  try {
    (deps.download ?? downloadBlob)(await (deps.render ?? renderCard)(content));
    return 'downloaded';
  } catch {
    return 'failed';
  }
};

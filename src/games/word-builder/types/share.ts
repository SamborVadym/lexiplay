/** What the player gets after pressing Share: the share sheet took it, it was copied, the player closed the sheet, or nothing worked. */
export type ShareOutcome = 'shared' | 'copied' | 'downloaded' | 'cancelled' | 'failed' | 'blocked';

/** What the Share button shows next to it. */
export type ShareStatus = 'idle' | 'copied' | 'downloaded' | 'failed' | 'blocked';

/** What a shared result says. It never includes the words the player missed. */
export type ShareContent = {
  bigWord: string;
  found: number;
  total: number;
  /** Set for a daily round: the streak after it. */
  dailyStreak?: number | null;
  /** Set for a daily challenge attempt: Daily #number and, when it counts, the place that day. */
  challenge?: { number: number; place: number | null; total: number | null } | null;
};

/** The parts of `navigator` that sharing uses (for tests). */
export type ShareTarget = {
  share?: (data: { title?: string; text?: string; files?: File[] }) => Promise<void>;
  /** Whether the browser can share these files (an image to Instagram Stories, for example). */
  canShare?: (data: { files?: File[] }) => boolean;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

/** One way to share to a network without any SDK: a plain link that opens the network's own share page. */
export type ShareLink = {
  id: 'telegram' | 'whatsapp' | 'viber' | 'x' | 'facebook' | 'reddit';
  label: string;
  href: string;
  /** Web pages open in a new tab; an app link (viber://) hands over to the app instead. */
  newTab: boolean;
};

/** One thing to draw on the result card (kept as plain data so the layout can be tested without a canvas). */
export type CardOp =
  | { kind: 'rect'; x: number; y: number; width: number; height: number; radius: number; fill: string }
  | { kind: 'text'; text: string; x: number; y: number; size: number; weight: 400 | 700; fill: string; maxWidth: number };

export type CardLayout = { width: number; height: number; background: string; ops: CardOp[] };

/** One line of a shared result. The text and the picture are both built from the same list, so they can't drift apart. */
export type ShareSection = { kind: 'title' | 'word' | 'streak' | 'place' | 'found' | 'link'; text: string };

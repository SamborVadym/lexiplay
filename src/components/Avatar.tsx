import type { AvatarFrame } from '../types/achievements';
import { initials } from '../utils/avatar';

type Props = { url: string | null; name: string; className: string; frame?: AvatarFrame };

/** The photo, or the initials when there is none. */
const Face = ({ url, name, className }: Omit<Props, 'frame'>) =>
  url ? (
    <img src={url} alt="" aria-hidden="true" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-700 font-bold`}>
      {initials(name) || '👤'}
    </span>
  );

/**
 * The profile photo in a circle, or the initials when there is none; it never shrinks, so a long line next to it can't
 * squeeze it into an oval. With a `frame` (unlocked by badges) a coloured ring goes around it, inside the same size.
 * Decorative: the button or text around it names it.
 */
export const Avatar = ({ url, name, className, frame }: Props) =>
  frame && frame.id !== 'none' ? (
    <span aria-hidden="true" data-frame={frame.id} className={`${className} inline-flex shrink-0 rounded-full p-[3px] ${frame.className}`}>
      <Face url={url} name={name} className="size-full ring-2 ring-slate-900" />
    </span>
  ) : (
    <Face url={url} name={name} className={className} />
  );

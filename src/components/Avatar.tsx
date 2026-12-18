import { initials } from '../utils/avatar';

type Props = { url: string | null; name: string; className: string };

/**
 * The profile photo in a circle, or the initials when there is none; it never shrinks, so a long line next to it can't
 * squeeze it into an oval. Decorative: the button or text around it names it.
 */
export const Avatar = ({ url, name, className }: Props) =>
  url ? (
    <img src={url} alt="" aria-hidden="true" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-700 font-bold`}>
      {initials(name) || '👤'}
    </span>
  );

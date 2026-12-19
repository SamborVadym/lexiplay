import type { ComponentProps } from 'react';

type Props = { active: boolean } & Omit<ComponentProps<'button'>, 'className' | 'type' | 'aria-pressed'>;

/** A small pill that switches a filter or tab on; the pressed state is in `aria-pressed`. */
export const Chip = ({ active, ...rest }: Props) => (
  <button
    type="button"
    aria-pressed={active}
    className={`h-8 rounded-full px-3 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 ${
      active ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
    }`}
    {...rest}
  />
);

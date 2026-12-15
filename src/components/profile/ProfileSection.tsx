import type { ReactNode } from 'react';

type Props = { title: string; children: ReactNode };

/** One block of the profile page. New settings (a game's own, for example) are added as another section. */
export const ProfileSection = ({ title, children }: Props) => (
  <section aria-label={title} className="rounded-3xl bg-slate-800 p-5 sm:p-6">
    <h2 className="mb-4 text-lg font-extrabold text-slate-100">{title}</h2>
    {children}
  </section>
);

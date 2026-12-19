import type { ReactNode } from 'react';

type Props = { id?: string | undefined; children: ReactNode; className?: string };

/** An error message that screen readers announce. One colour for every error on the platform. */
export const Alert = ({ id, children, className = '' }: Props) => (
  <p id={id} role="alert" className={`text-rose-400 ${className}`.trim()}>
    {children}
  </p>
);

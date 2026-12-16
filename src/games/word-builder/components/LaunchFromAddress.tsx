import { useInRouterContext } from 'react-router';
import { useLaunch } from '../hooks/useLaunch';
import type { RoundRules } from '../types/round';

type Props = { ready: boolean; onStartDaily: () => void; onStartWith: (rules: RoundRules) => void };

const Starter = ({ ready, onStartDaily, onStartWith }: Props) => {
  useLaunch(ready, { startDaily: onStartDaily, startWith: onStartWith });
  return null;
};

/** Starts what the address asks for (see `useLaunch`). Renders nothing (and nothing outside a router). */
export const LaunchFromAddress = (props: Props) => (useInRouterContext() ? <Starter {...props} /> : null);

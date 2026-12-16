import { useInRouterContext } from 'react-router';
import { useChallengeFriend } from '../hooks/useChallengeFriend';
import { useLaunch } from '../hooks/useLaunch';
import type { RoundRules } from '../types/round';

type Props = { ready: boolean; onStartDaily: () => void; onStartWith: (rules: RoundRules) => void };

const Starter = ({ ready, onStartDaily, onStartWith }: Props) => {
  const { challenge } = useChallengeFriend();
  useLaunch(ready, { startDaily: onStartDaily, startWith: onStartWith, startDuel: challenge });
  return null;
};

/** Starts what the address asks for (see `useLaunch`). Renders nothing (and nothing outside a router). */
export const LaunchFromAddress = (props: Props) => (useInRouterContext() ? <Starter {...props} /> : null);

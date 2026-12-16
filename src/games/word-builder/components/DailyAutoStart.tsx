import { useInRouterContext } from 'react-router';
import { useAutoStartDaily } from '../hooks/useAutoStartDaily';

type Props = { ready: boolean; onStartDaily: () => void };

const Starter = ({ ready, onStartDaily }: Props) => {
  useAutoStartDaily(ready, onStartDaily);
  return null;
};

/** Starts the daily word when the page was opened with `?play=daily`. Renders nothing (and nothing outside a router). */
export const DailyAutoStart = (props: Props) => (useInRouterContext() ? <Starter {...props} /> : null);

import { useInRouterContext } from 'react-router';
import { useDurationFromAddress } from '../hooks/useDurationFromAddress';
import type { Duration } from '../types/settings';

type Props = { onChoose: (duration: Duration) => void };

const Chooser = ({ onChoose }: Props) => {
  useDurationFromAddress(onChoose);
  return null;
};

/** Applies a test length from the address (see `useDurationFromAddress`). Renders nothing (and nothing outside a router). */
export const DurationFromAddress = (props: Props) => {
  const routed = useInRouterContext();
  return routed ? <Chooser {...props} /> : null;
};

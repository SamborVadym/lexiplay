import { INCOMING_QUERY, INCOMING_SHOWN, incomingDuels } from '../utils/duelRecord';
import { useDuelRecord } from './useDuelRecord';

/** Invitations and duels where it's the signed-in player's turn: the first few, and whether there are more. */
export const useIncomingDuels = () => {
  const { record, avatarOf } = useDuelRecord(INCOMING_QUERY);
  const all = record ? incomingDuels(record.items) : [];
  return { items: all.slice(0, INCOMING_SHOWN), more: all.length > INCOMING_SHOWN, avatarOf };
};

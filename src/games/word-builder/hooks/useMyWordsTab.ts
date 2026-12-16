import { useState } from 'react';
import { useCollection } from './useCollection';

export type MyWordsTab = 'saved' | 'collection';

/** Which tab of My words is open; the Collection tab is there only when the player has a collection (signed in). */
export const useMyWordsTab = () => {
  const { available } = useCollection();
  const [tab, setTab] = useState<MyWordsTab>('saved');
  return { tabs: available, tab: available ? tab : 'saved', setTab };
};

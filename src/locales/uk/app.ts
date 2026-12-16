import { common } from './common';
import { home } from './home';
import { auth } from './auth';
import { profile } from './profile';
import { privacy } from './privacy';
import { stats } from './stats';

/** Ukrainian shell text: the areas merged. A test checks it has exactly the keys of English. */
export const uk = {
  ...common,
  ...home,
  ...auth,
  ...profile,
  ...privacy,
  ...stats,
} as const;

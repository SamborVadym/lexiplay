import { common } from './common';
import { home } from './home';
import { auth } from './auth';
import { profile } from './profile';
import { privacy } from './privacy';
import { stats } from './stats';
import { achievements } from './achievements';

/** Ukrainian shell text: the areas merged. A test checks it has exactly the keys of English. */
export const uk = {
  ...common,
  ...home,
  ...auth,
  ...profile,
  ...privacy,
  ...stats,
  ...achievements,
} as const;

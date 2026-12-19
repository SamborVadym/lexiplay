import type { WordPair } from '../types/memory';

/**
 * Pairs for playing without the database (no Supabase, offline, development). The real words come from Word Builder's
 * dictionary in the `words` table; this small set is not meant to grow into a copy of it. Each Ukrainian text differs.
 */
export const FALLBACK_PAIRS: readonly WordPair[] = [
  { en: 'cat', uk: 'кіт' },
  { en: 'dog', uk: 'собака' },
  { en: 'sun', uk: 'сонце' },
  { en: 'tea', uk: 'чай' },
  { en: 'egg', uk: 'яйце' },
  { en: 'box', uk: 'коробка' },
  { en: 'pen', uk: 'ручка' },
  { en: 'hat', uk: 'капелюх' },
  { en: 'cup', uk: 'чашка' },
  { en: 'bread', uk: 'хліб' },
  { en: 'house', uk: 'будинок' },
  { en: 'river', uk: 'річка' },
  { en: 'apple', uk: 'яблуко' },
  { en: 'chair', uk: 'стілець' },
  { en: 'water', uk: 'вода' },
  { en: 'green', uk: 'зелений' },
  { en: 'happy', uk: 'щасливий' },
  { en: 'friend', uk: 'друг' },
  { en: 'window', uk: 'вікно' },
  { en: 'garden', uk: 'сад' },
  { en: 'winter', uk: 'зима' },
  { en: 'kitchen', uk: 'кухня' },
  { en: 'morning', uk: 'ранок' },
  { en: 'teacher', uk: 'вчитель' },
];

import type { LocalPicture } from '../types/picture';

/**
 * A small bundled set, three pictures a group, for playing without the server (no Supabase, or it can't be reached).
 * Such a round counts nowhere. The real bank (130+ pictures) is in the database; don't grow this into a copy of it.
 */
export const FALLBACK_PICTURES: readonly LocalPicture[] = [
  { emoji: '🐱', word: 'cat', uk: 'кіт', category: 'animals' },
  { emoji: '🐶', word: 'dog', uk: 'собака', category: 'animals' },
  { emoji: '🐸', word: 'frog', uk: 'жаба', category: 'animals' },
  { emoji: '🍎', word: 'apple', uk: 'яблуко', category: 'food' },
  { emoji: '🍌', word: 'banana', uk: 'банан', category: 'food' },
  { emoji: '🧀', word: 'cheese', uk: 'сир', category: 'food' },
  { emoji: '🔑', word: 'key', uk: 'ключ', category: 'things' },
  { emoji: '📖', word: 'book', uk: 'книжка', category: 'things' },
  { emoji: '🎈', word: 'balloon', uk: 'повітряна кулька', category: 'things' },
  { emoji: '☀️', word: 'sun', uk: 'сонце', category: 'nature' },
  { emoji: '🌈', word: 'rainbow', uk: 'веселка', category: 'nature' },
  { emoji: '🌳', word: 'tree', uk: 'дерево', category: 'nature' },
  { emoji: '🚗', word: 'car', uk: 'машина', category: 'transport' },
  { emoji: '🚌', word: 'bus', uk: 'автобус', category: 'transport' },
  { emoji: '🚀', word: 'rocket', uk: 'ракета', category: 'transport' },
  { emoji: '🧦', word: 'socks', uk: 'шкарпетки', category: 'clothes' },
  { emoji: '🧢', word: 'cap', uk: 'кепка', category: 'clothes' },
  { emoji: '👗', word: 'dress', uk: 'сукня', category: 'clothes' },
];

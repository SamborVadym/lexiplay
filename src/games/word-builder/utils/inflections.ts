/**
 * True when `word` is just another word of `known` plus "s" (plural) or "ed"/"d" (past tense): games, hated, owned.
 * Mirrored by the build script, which drops such forms from the dictionary (a test keeps both in sync).
 * Words ending in "eed" are skipped for the "d" rule so seed, feed and weed don't look like see+d.
 */
export const isPlainInflection = (word: string, known: ReadonlySet<string>): boolean =>
  (word.endsWith('s') && known.has(word.slice(0, -1))) ||
  (word.endsWith('ed') && known.has(word.slice(0, -2))) ||
  (word.endsWith('ed') && !word.endsWith('eed') && known.has(word.slice(0, -1)));

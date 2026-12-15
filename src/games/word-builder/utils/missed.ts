import type { DefinitionResult } from '../types/definitions';
import type { Translate } from '../types/i18n';
import { defaultTranslate } from './i18n';

/** How many missed words get a definition on the results screen (each one may be an online lookup). */
export const MISSED_LIMIT = 8;
const MAX_DEFINITION_LENGTH = 90;

/** The longest words the player didn't find (longest first, `possible` is already sorted that way), and how many more there are. */
export const missedWords = (
  possible: readonly string[],
  found: readonly string[],
  limit = MISSED_LIMIT,
): { words: string[]; more: number } => {
  const foundSet = new Set(found);
  const missed = possible.filter((word) => !foundSet.has(word));
  return { words: missed.slice(0, limit), more: Math.max(0, missed.length - limit) };
};

/** One short line: the first definition, cut at a word boundary with "…" when it is long. */
export const shortDefinition = (result: DefinitionResult, maxLength = MAX_DEFINITION_LENGTH): string | null => {
  if (result.status !== 'found') return null;
  const first = result.entries[0];
  if (first === undefined) return null;
  const text = first.text.trim().replace(/\.$/, '');
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const space = cut.lastIndexOf(' ');
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[,;:.]$/, '')}…`;
};

/** What the missed-words list shows next to a word while its definition loads, once it is there, or when it isn't. */
export const definitionLine = (result: DefinitionResult | undefined, t: Translate = defaultTranslate): string => {
  if (result === undefined) return t('definition.loading');
  if (result.status === 'unavailable') return t('definition.unavailable');
  return shortDefinition(result) ?? t('definition.missing');
};

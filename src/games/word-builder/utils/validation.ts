import { MIN_WORD_LENGTH } from './config';
import { isPlainInflection } from './inflections';
import type { ValidateArgs, ValidationError, ValidationResult } from '../types/game';
import type { MessageKey, Translate } from '../types/i18n';
import { defaultTranslate } from './i18n';
import { canBuild } from './letters';

/** The one place that decides whether a word counts. Pure, so a multiplayer server can reuse it. */
export const validateWord = ({ word, bigWord, found, dictionary, minLength = MIN_WORD_LENGTH }: ValidateArgs): ValidationResult => {
  if (word.length < minLength) return { ok: false, error: 'too-short' };
  if (word === bigWord) return { ok: false, error: 'is-big-word' };
  if (!canBuild(word, bigWord)) return { ok: false, error: 'bad-letters' };
  if (found.includes(word)) return { ok: false, error: 'duplicate' };
  if (!dictionary.has(word)) {
    // A plural (+s) or past tense (+ed) of a listed word is not a new word, and never goes to the online check.
    return { ok: false, error: isPlainInflection(word, dictionary) ? 'inflected' : 'not-a-word' };
  }
  return { ok: true };
};

const ERROR_KEYS: Record<ValidationError, MessageKey> = {
  'too-short': 'validation.tooShort',
  'is-big-word': 'validation.isBigWord',
  'bad-letters': 'validation.badLetters',
  duplicate: 'validation.duplicate',
  'not-a-word': 'validation.notAWord',
  inflected: 'validation.inflected',
  'check-failed': 'validation.checkFailed',
  'non-english': 'validation.nonEnglish',
};

/** The message for a rejected word, in the language of `t` (English when none is given). */
export const errorMessage = (error: ValidationError, minLength = MIN_WORD_LENGTH, t: Translate = defaultTranslate): string =>
  t(ERROR_KEYS[error], { letters: t('letters', { count: minLength }) });

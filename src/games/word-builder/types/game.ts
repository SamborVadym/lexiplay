export type Phase = 'idle' | 'playing' | 'finished';

export type ValidationError =
  | 'too-short'
  | 'is-big-word'
  | 'bad-letters'
  | 'duplicate'
  | 'not-a-word'
  | 'inflected'
  | 'non-english'
  | 'check-failed';

export type ValidationResult = { ok: true } | { ok: false; error: ValidationError };

export type ValidateArgs = {
  word: string;
  bigWord: string;
  found: readonly string[];
  dictionary: ReadonlySet<string>;
  minLength?: number;
};

export type GameState = {
  phase: Phase;
  bigWord: string;
  /** Shortest word that counts this round (a setting). */
  minLength: number;
  /** Accepted words, newest first. */
  words: string[];
  error: ValidationError | null;
};

export type GameAction =
  | { type: 'start'; bigWord: string; minLength?: number }
  | { type: 'submit'; word: string; dictionary: ReadonlySet<string> }
  | { type: 'acceptVerified'; word: string; bigWord: string }
  | { type: 'reject'; error: ValidationError; bigWord: string }
  | { type: 'badCharacters' }
  | { type: 'clearError' }
  | { type: 'finish' }
  | { type: 'reset' };

/** A word of the results list, marked found or missed. */
export type ResultWord = { word: string; found: boolean };

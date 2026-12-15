export interface MissedWord {
  word: string;
  /** Letters of this word that had a wrong key at least once. */
  count: number;
}

export interface MissedKey {
  /** The letter that should have been typed ("space" for a space). */
  key: string;
  count: number;
}

export type TextVariant = 'paragraphs' | 'punctuation';

export interface GeneratedText {
  text: string;
  /** Indexes where a new paragraph starts (after the first one). The text between them is a space. */
  paragraphStarts: number[];
}

export interface TextWord {
  /** Index of the word's first character in the whole text. */
  start: number;
  /** The word with its trailing space, if any. */
  text: string;
}

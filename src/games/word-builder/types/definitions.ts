export type DefinitionEntry = { partOfSpeech: string; text: string };

export type DefinitionResult =
  | { status: 'found'; entries: DefinitionEntry[] }
  | { status: 'missing' }
  | { status: 'unavailable' };

/** What the definition tooltip is showing. */
export type HintState = { status: 'idle' } | { status: 'loading' } | DefinitionResult;

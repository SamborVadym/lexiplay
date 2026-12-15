export type DictionaryState =
  | { status: 'loading' }
  | { status: 'ready'; words: ReadonlySet<string> }
  | { status: 'error' };

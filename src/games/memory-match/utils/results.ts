/** What the results say under the time: a new record, the best to beat, or why the board doesn't count. */
export const resultNoteKey = ({
  online,
  signedIn,
  paced,
  ms,
  bestMs,
}: {
  online: boolean;
  signedIn: boolean;
  paced: boolean;
  ms: number;
  bestMs: number | null;
}): 'results.offline' | 'results.signIn' | 'results.tooFast' | 'results.first' | 'results.record' | 'results.best' => {
  if (!online) return 'results.offline';
  if (!signedIn) return 'results.signIn';
  if (!paced) return 'results.tooFast';
  if (bestMs === null) return 'results.first';
  return ms < bestMs ? 'results.record' : 'results.best';
};

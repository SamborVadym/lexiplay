import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { BIG_WORDS, checkWordOnlineIfKnown } from '../data/words';
import { GAME_DURATION_SECONDS, MIN_WORD_LENGTH } from '../utils/config';
import { dailyWord, dateKey } from '../utils/daily';
import { feedbackFor } from '../utils/feedback';
import { gameReducer, initialGameState } from '../utils/game';
import { keepPicked, sanitizeInput, tapTile } from '../utils/letters';
import type { FeedbackKind } from '../types/feedback';
import type { LookupResult } from '../types/network';
import type { RoundSource } from '../types/round';
import { roundDictionary } from '../utils/round';
import { possibleWords, totalWords } from '../utils/possible';
import { pickRandom } from '../utils/random';
import { validateWord } from '../utils/validation';
import { useCountdown } from './useCountdown';

type Options = {
  dictionary: ReadonlySet<string>;
  bigWords?: readonly string[];
  random?: () => number;
  durationSeconds?: number;
  minLength?: number;
  /** Fallback for words missing from the offline list. */
  lookup?: (word: string) => Promise<LookupResult>;
  /** Today's date, for the daily word. */
  now?: () => Date;
  /** Called when a word is accepted or rejected and when time runs out (for sounds and animations). */
  onFeedback?: (kind: FeedbackKind) => void;
  /** Rounds from the database (when Supabase is set up); without it, rounds come from `dictionary` and `bigWords`. */
  rounds?: RoundSource | undefined;
};

type Entry = { input: string; picked: number[] };

const EMPTY_ENTRY: Entry = { input: '', picked: [] };

/** Solo game state. A multiplayer mode can reuse the reducer and swap where the big word and timer come from. */
export const useGame = ({
  dictionary,
  bigWords = BIG_WORDS,
  random = Math.random,
  durationSeconds = GAME_DURATION_SECONDS,
  minLength = MIN_WORD_LENGTH,
  lookup = checkWordOnlineIfKnown,
  now = () => new Date(),
  onFeedback,
  rounds,
}: Options) => {
  const [state, dispatch] = useReducer(gameReducer, initialGameState);
  const previousState = useRef(state);

  useEffect(() => {
    const kind = feedbackFor(previousState.current, state);
    previousState.current = state;
    if (kind !== null) onFeedback?.(kind);
  }, [state, onFeedback]);
  // What the player is building. `picked` holds the tapped tiles, by index, so the tapped tile (not just the first one
  // with that letter) shows as used. Updated as one value, so quick taps never read a stale input.
  const [entry, setEntry] = useState<Entry>(EMPTY_ENTRY);
  const { input, picked } = entry;
  const [pending, setPending] = useState(0);
  // The day (YYYY-MM-DD) of the shared daily word if this round is one, fixed when it starts: a round that runs past
  // midnight still counts for the day it was started on.
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  // Words being checked online right now, so a quick second submit of the same word doesn't start another check.
  const pendingWords = useRef(new Set<string>());

  // Computed once per round (the big word only changes at the start).
  // The words of this round: from its database round, else the whole bundled dictionary.
  const [roundWords, setRoundWords] = useState<ReadonlySet<string> | null>(null);
  const words = roundWords ?? dictionary;
  const possible = useMemo(() => possibleWords(state.bigWord, words, state.minLength), [state.bigWord, words, state.minLength]);
  // A database round is on its way (or failed): starting twice is ignored, and the start screen can say so.
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  // "End game" pauses the clock and asks before finishing early, so a stray tap doesn't end the round.
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [endedEarly, setEndedEarly] = useState(false);

  const finish = useCallback(() => dispatch({ type: 'finish' }), []);
  const remaining = useCountdown(durationSeconds, state.phase === 'playing', finish, confirmingEnd);

  const updateInput = (change: (input: string) => string) =>
    setEntry((current) => {
      const next = change(current.input);
      return { input: next, picked: keepPicked(state.bigWord, next, current.picked) };
    });

  const begin = (bigWord: string, date: string | null, ownWords: ReadonlySet<string> | null = null) => {
    setRoundWords(ownWords);
    setEntry(EMPTY_ENTRY);
    setShowAll(false);
    setConfirmingEnd(false);
    setEndedEarly(false);
    setDailyDate(date);
    dispatch({ type: 'start', bigWord, minLength });
  };

  /**
   * With the database: one round from it (or from the rounds already loaded), else the bundled words. The bundled
   * dictionary is loaded only then, so normally the browser never downloads the whole word list.
   */
  const startFromDatabase = async (source: RoundSource, date: string | null) => {
    if (starting) return;
    setStarting(true);
    setStartFailed(false);
    const round = await source.load(date ?? undefined);
    if (round) {
      setStarting(false);
      begin(round.bigWord, date, roundDictionary(round, minLength));
      return;
    }
    const fallback = await source.fallback().catch(() => null);
    setStarting(false);
    if (!fallback) {
      setStartFailed(true);
      return;
    }
    begin(date ? dailyWord(date, bigWords) : pickRandom(bigWords, random), date, fallback);
  };

  const start = () => {
    if (rounds) void startFromDatabase(rounds, null);
    else begin(pickRandom(bigWords, random), null);
  };

  /** Everyone gets the same big word on the same day (from the database, else picked from the date). */
  const startDaily = () => {
    const date = dateKey(now());
    if (rounds) void startFromDatabase(rounds, date);
    else begin(dailyWord(date, bigWords), date);
  };

  const reset = () => {
    setEntry(EMPTY_ENTRY);
    setDailyDate(null);
    setShowAll(false);
    setConfirmingEnd(false);
    setEndedEarly(false);
    dispatch({ type: 'reset' });
  };

  const toggleShowAll = () => setShowAll((value) => !value);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const cleaned = sanitizeInput(raw);
    updateInput(() => cleaned);
    // Anything but a-z is dropped; tell the player instead of silently ignoring the key (e.g. Ukrainian layout).
    dispatch({ type: cleaned.length < raw.length ? 'badCharacters' : 'clearError' });
  };

  /** Tap a letter tile to add its letter (for touch screens); a used tile does nothing. */
  const tap = (index: number) => {
    setEntry((current) => tapTile(state.bigWord, current.input, current.picked, index) ?? current);
    dispatch({ type: 'clearError' });
  };

  const backspace = () => updateInput((value) => value.slice(0, -1));

  const clear = () => updateInput(() => '');

  const verifyOnline = async (word: string, bigWord: string) => {
    pendingWords.current.add(word);
    setPending((count) => count + 1);
    // A failed lookup (for example the offline word list chunk can't be loaded) is "unavailable", never a hang.
    const result = await lookup(word).catch((): LookupResult => 'unavailable');
    pendingWords.current.delete(word);
    setPending((count) => count - 1);
    dispatch(
      result === 'found'
        ? { type: 'acceptVerified', word, bigWord }
        : { type: 'reject', error: result === 'missing' ? 'not-a-word' : 'check-failed', bigWord },
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (input === '') return;
    const word = input;
    setEntry(EMPTY_ENTRY);
    const result = validateWord({ word, bigWord: state.bigWord, found: state.words,
      dictionary: words,
      minLength: state.minLength,
    });
    // Only a word that follows every rule but is missing from the offline list goes online; the game never waits for it.
    if (!result.ok && result.error === 'not-a-word') {
      if (pendingWords.current.has(word)) return;
      void verifyOnline(word, state.bigWord);
      return;
    }
    dispatch({ type: 'submit', word, dictionary: words });
  };

  return {
    phase: state.phase,
    bigWord: state.bigWord,
    daily: dailyDate !== null,
    dailyDate,
    minLength: state.minLength,
    words: state.words,
    error: state.error,
    input,
    picked,
    remaining,
    checking: pending > 0,
    possible,
    possibleCount: possible.length,
    total: totalWords(possible, state.words),
    showAll,
    toggleShowAll,
    confirmingEnd,
    endedEarly,
    askEnd: () => setConfirmingEnd(true),
    cancelEnd: () => setConfirmingEnd(false),
    /** Finishes the round now; it counts like a round that ran out of time. */
    endNow: () => {
      setConfirmingEnd(false);
      setEndedEarly(true);
      finish();
    },
    start,
    startDaily,
    starting,
    startFailed,
    reset,
    handleChange,
    handleSubmit,
    tap,
    backspace,
    clear,
  };
};

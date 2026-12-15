/** Something in the round the player gets a sound or an animation for. */
export type FeedbackKind = 'accept' | 'reject' | 'finish';

/** One beep: frequency in Hz, start and length in seconds from when the sound plays. */
export type Tone = { frequency: number; start: number; duration: number; type: OscillatorType };

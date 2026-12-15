export interface ChartPoint {
  /** Seconds since the start (1, 2, 3…). */
  second: number;
  /** WPM from the start up to this second. */
  wpm: number;
  /** Mistakes made during this second. */
  mistakes: number;
}

export interface ChartSize {
  width: number;
  height: number;
}

export interface ChartLayout {
  maxWpm: number;
  line: string;
  /** Seconds with mistakes, drawn as red dots on the line. */
  mistakeDots: { second: number; x: number; y: number; radius: number; mistakes: number }[];
  /** Horizontal guide lines with their WPM labels. */
  gridLines: { wpm: number; y: number }[];
  /** Labels on the time axis. */
  timeLabels: { second: number; x: number }[];
}

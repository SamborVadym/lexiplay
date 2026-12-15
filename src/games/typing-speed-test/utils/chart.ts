import type { Translate } from '../types/i18n';
import { defaultTranslate } from './i18n';
import { wordsPerMinute } from './stats';
import type { ProgressPoint } from '../types/session';
import type { ChartLayout, ChartPoint, ChartSize } from '../types/chart';

const MS_PER_SECOND = 1000;
/** The WPM axis grows in steps of 40, so its quarter lines are whole tens. */
const WPM_STEP = 40;
const GRID_PARTS = 4;

/** The last progress at or before a moment. */
const progressAt = (timeline: readonly ProgressPoint[], at: number): ProgressPoint | undefined =>
  timeline.findLast((point) => point.at <= at);

/** WPM and new mistakes for every second of the test. */
export const buildChartPoints = (
  timeline: readonly ProgressPoint[],
  elapsedMs: number,
): ChartPoint[] => {
  const seconds = Math.ceil(elapsedMs / MS_PER_SECOND);
  const points: ChartPoint[] = [];
  let mistakesBefore = 0;

  for (let second = 1; second <= seconds; second += 1) {
    const at = Math.min(second * MS_PER_SECOND, elapsedMs);
    const progress = progressAt(timeline, at);
    const mistakes = progress?.mistakes ?? 0;

    points.push({
      second,
      wpm: wordsPerMinute(progress?.correctChars ?? 0, at),
      mistakes: mistakes - mistakesBefore,
    });
    mistakesBefore = mistakes;
  }

  return points;
};

/** The top of the WPM axis: the highest value rounded up to a step of 40. */
export const chartMaxWpm = (points: readonly ChartPoint[]): number =>
  Math.max(WPM_STEP, Math.ceil(Math.max(0, ...points.map(({ wpm }) => wpm)) / WPM_STEP) * WPM_STEP);

/** Where a point sits in the SVG. The first second is on the left edge. */
export const toChartXY = (
  point: ChartPoint,
  count: number,
  maxWpm: number,
  { width, height }: ChartSize,
): { x: number; y: number } => ({
  x: count <= 1 ? 0 : ((point.second - 1) / (count - 1)) * width,
  y: height - (point.wpm / maxWpm) * height,
});

/** An SVG polyline "points" attribute for the WPM line. */
export const toPolyline = (points: readonly ChartPoint[], maxWpm: number, size: ChartSize): string =>
  points
    .map((point) => {
      const { x, y } = toChartXY(point, points.length, maxWpm, size);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

const BASE_DOT_RADIUS = 3;
const MAX_EXTRA_DOT_RADIUS = 3;

/** A dot grows with the mistakes in that second, up to a limit. */
export const mistakeDotRadius = (mistakes: number): number =>
  BASE_DOT_RADIUS + Math.min(mistakes, MAX_EXTRA_DOT_RADIUS);

/** Tooltip text for a second with mistakes, e.g. "4s: 2 mistakes". */
export const mistakeLabel = (second: number, mistakes: number, t: Translate = defaultTranslate): string =>
  `${t('unit.seconds', { count: second })}: ${t('mistakes.count', { count: mistakes })}`;

export const CHART_SIZE: ChartSize = { width: 600, height: 160 };
const TIME_LABEL_STEP = 10;

/** Everything the speed chart draws. */
export const buildChartLayout = (
  points: readonly ChartPoint[],
  size: ChartSize = CHART_SIZE,
): ChartLayout => {
  const maxWpm = chartMaxWpm(points);
  const place = (point: ChartPoint) => toChartXY(point, points.length, maxWpm, size);

  return {
    maxWpm,
    line: toPolyline(points, maxWpm, size),
    mistakeDots: points
      .filter(({ mistakes }) => mistakes > 0)
      .map((point) => ({
        second: point.second,
        radius: mistakeDotRadius(point.mistakes),
        mistakes: point.mistakes,
        ...place(point),
      })),
    gridLines: Array.from({ length: GRID_PARTS + 1 }, (_, part) => ({
      wpm: (maxWpm / GRID_PARTS) * part,
      y: size.height - (part / GRID_PARTS) * size.height,
    })),
    timeLabels: points
      .filter(({ second }) => second === 1 || second % TIME_LABEL_STEP === 0)
      .map((point) => ({ second: point.second, x: place(point).x })),
  };
};

import { SpeedChart } from './SpeedChart';
import type { ChartLayout } from '../types/chart';
import type { TestStats } from '../types/results';

interface ResultsProps {
  stats: TestStats;
  isNewBest: boolean;
  /** Raw WPM equals WPM when wrong keys are never accepted, so it is shown only without stop on error. */
  showRawWpm: boolean;
  chart: ChartLayout | null;
}

export const Results = ({ stats, isNewBest, showRawWpm, chart }: ResultsProps) => (
  <section aria-label="Results" className="flex flex-col gap-6">
    {isNewBest && <p className="text-lg font-semibold text-emerald-400">New personal best!</p>}
    <div className="flex flex-wrap items-end gap-10">
      <div>
        <p className="text-sm uppercase tracking-wide text-slate-500">WPM</p>
        <p data-testid="result-wpm" className="text-6xl font-bold text-amber-400">
          {stats.wpm}
        </p>
      </div>
      <div>
        <p className="text-sm uppercase tracking-wide text-slate-500">Accuracy</p>
        <p data-testid="result-accuracy" className="text-6xl font-bold text-amber-400">
          {stats.accuracy}%
        </p>
      </div>
    </div>
    <dl className="grid grid-cols-2 gap-4 text-slate-300 sm:grid-cols-4">
      {showRawWpm && (
        <div>
          <dt className="text-xs uppercase text-slate-500">Raw WPM</dt>
          <dd className="text-xl">{stats.rawWpm}</dd>
        </div>
      )}
      <div>
        <dt className="text-xs uppercase text-slate-500">Correct characters</dt>
        <dd className="text-xl text-emerald-400">{stats.correctChars}</dd>
      </div>
      <div>
        <dt className="text-xs uppercase text-slate-500">Mistakes</dt>
        <dd className="text-xl text-rose-400">{stats.mistakes}</dd>
      </div>
      <div>
        <dt className="text-xs uppercase text-slate-500">Time</dt>
        <dd className="text-xl">{Math.round(stats.elapsedMs / 1000)}s</dd>
      </div>
    </dl>
    {chart !== null && <SpeedChart layout={chart} />}
  </section>
);

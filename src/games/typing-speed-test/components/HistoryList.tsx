import { formatTime } from '../utils/format';
import { variantLabel } from '../utils/text';
import type { TestResult } from '../types/results';

interface HistoryListProps {
  history: readonly TestResult[];
  best: TestResult | null;
}

export const HistoryList = ({ history, best }: HistoryListProps) => {
  if (history.length === 0) {
    return null;
  }

  return (
    <section aria-label="Your results" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-slate-200">Your results in this tab</h2>
      {best && (
        <p className="text-sm text-slate-400">
          Best: <span className="font-semibold text-amber-400">{best.wpm} WPM</span> with{' '}
          {best.accuracy}% accuracy
        </p>
      )}
      <table className="w-full text-left text-sm text-slate-300">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="py-1 pr-3">Time</th>
            <th className="py-1 pr-3">WPM</th>
            <th className="py-1 pr-3">Accuracy</th>
            <th className="py-1 pr-3">Mode</th>
          </tr>
        </thead>
        <tbody>
          {history.map((result) => (
            <tr
              key={result.finishedAt}
              className={result === best ? 'text-amber-300' : undefined}
            >
              <td className="py-1 pr-3">{formatTime(result.finishedAt)}</td>
              <td className="py-1 pr-3">{result.wpm}</td>
              <td className="py-1 pr-3">{result.accuracy}%</td>
              <td className="py-1 pr-3">
                {variantLabel(result.variant)}, {result.duration}s
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

import { heatClassName } from '../utils/styles';
import type { KeyHeatRows } from '../types/keyboard';

interface KeyboardHeatmapProps {
  rows: KeyHeatRows;
}

export const KeyboardHeatmap = ({ rows }: KeyboardHeatmapProps) => (
  <figure className="flex flex-col gap-2">
    <figcaption className="text-sm uppercase tracking-wide text-slate-500">
      Where your mistakes are
    </figcaption>
    <div data-testid="keyboard-heatmap" className="flex flex-col items-center gap-1">
      {rows.map((row) => (
        <div key={row.map(({ key }) => key).join('')} className="flex gap-1">
          {row.map(({ key, count, level }) => (
            <span
              key={key}
              data-level={level}
              title={count > 0 ? `${count} missed` : undefined}
              className={`flex h-9 items-center justify-center rounded font-mono text-sm sm:h-10 ${
                key === ' ' ? 'w-44 sm:w-72' : 'w-5 sm:w-9'
              } ${heatClassName(level)}`}
            >
              {key === ' ' ? 'space' : key}
            </span>
          ))}
        </div>
      ))}
    </div>
  </figure>
);

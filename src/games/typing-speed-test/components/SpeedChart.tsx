import { CHART_SIZE, mistakeLabel } from '../utils/chart';
import type { ChartLayout } from '../types/chart';
import { useI18n } from '../hooks/useI18n';

interface SpeedChartProps {
  layout: ChartLayout;
}

const PAD = { left: 36, right: 20, top: 8, bottom: 24 };

export const SpeedChart = ({ layout }: SpeedChartProps) => {
  const { t } = useI18n();
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm uppercase tracking-wide text-slate-500">
        {t('chart.title')} <span className="normal-case text-slate-600">{t('chart.mistakesNote')}</span>
      </figcaption>
      <svg
        data-testid="speed-chart"
        viewBox={`${-PAD.left} ${-PAD.top} ${CHART_SIZE.width + PAD.left + PAD.right} ${
          CHART_SIZE.height + PAD.top + PAD.bottom
        }`}
        className="w-full"
        aria-hidden="true"
      >
        {layout.gridLines.map(({ wpm, y }) => (
          <g key={wpm}>
            <line x1={0} x2={CHART_SIZE.width} y1={y} y2={y} className="stroke-slate-700" strokeWidth={1} />
            <text x={-8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11px]">
              {wpm}
            </text>
          </g>
        ))}
        {layout.timeLabels.map(({ second, x }) => (
          <text key={second} x={x} y={CHART_SIZE.height + 18} textAnchor="middle" className="fill-slate-500 text-[11px]">
            {t('unit.seconds', { count: second })}
          </text>
        ))}
        <polyline
          points={layout.line}
          fill="none"
          className="stroke-amber-400"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {layout.mistakeDots.map(({ second, x, y, radius, mistakes }) => (
          <circle key={second} data-testid="mistake-dot" cx={x} cy={y} r={radius} className="fill-rose-500">
            <title>{mistakeLabel(second, mistakes, t)}</title>
          </circle>
        ))}
      </svg>
    </figure>
  );
};

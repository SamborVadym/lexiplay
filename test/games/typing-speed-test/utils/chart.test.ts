import {
  buildChartLayout,
  buildChartPoints,
  chartMaxWpm,
  mistakeDotRadius,
  mistakeLabel,
  toChartXY,
  toPolyline,
} from '../../../../src/games/typing-speed-test/utils/chart';

const timeline = [
  { at: 500, correctChars: 5, mistakes: 0 },
  { at: 1500, correctChars: 10, mistakes: 2 },
  { at: 2500, correctChars: 20, mistakes: 3 },
];

describe('buildChartPoints', () => {
  it('gives cumulative WPM and new mistakes for every second', () => {
    expect(buildChartPoints(timeline, 3000)).toEqual([
      { second: 1, wpm: 60, mistakes: 0 }, // 5 chars in 1s
      { second: 2, wpm: 60, mistakes: 2 }, // 10 chars in 2s
      { second: 3, wpm: 80, mistakes: 1 }, // 20 chars in 3s
    ]);
  });

  it('uses the real end for a last partial second and zero before any input', () => {
    expect(buildChartPoints([{ at: 1200, correctChars: 5, mistakes: 0 }], 1500)).toEqual([
      { second: 1, wpm: 0, mistakes: 0 },
      { second: 2, wpm: 40, mistakes: 0 },
    ]);
  });

  it('is empty when no time passed', () => {
    expect(buildChartPoints([], 0)).toEqual([]);
  });
});

describe('chartMaxWpm', () => {
  it('rounds the top up to a step of 40, at least 40', () => {
    expect(chartMaxWpm([])).toBe(40);
    expect(chartMaxWpm([{ second: 1, wpm: 81, mistakes: 0 }])).toBe(120);
    expect(chartMaxWpm([{ second: 1, wpm: 40, mistakes: 0 }])).toBe(40);
  });
});

describe('chart geometry', () => {
  const size = { width: 100, height: 50 };

  it('places points from the left edge to the right edge', () => {
    expect(toChartXY({ second: 1, wpm: 0, mistakes: 0 }, 3, 40, size)).toEqual({ x: 0, y: 50 });
    expect(toChartXY({ second: 3, wpm: 40, mistakes: 0 }, 3, 40, size)).toEqual({ x: 100, y: 0 });
    expect(toChartXY({ second: 1, wpm: 20, mistakes: 0 }, 1, 40, size)).toEqual({ x: 0, y: 25 });
  });

  it('builds a polyline', () => {
    const points = [
      { second: 1, wpm: 0, mistakes: 0 },
      { second: 2, wpm: 40, mistakes: 0 },
    ];
    expect(toPolyline(points, 40, size)).toBe('0.0,50.0 100.0,0.0');
  });

  it('lays out the line, mistake dots, grid and time labels', () => {
    const points = buildChartPoints(timeline, 3000);
    const layout = buildChartLayout(points, { width: 200, height: 80 });

    expect(layout.maxWpm).toBe(80);
    expect(layout.line.split(' ')).toHaveLength(3);
    expect(layout.mistakeDots).toEqual([
      { second: 2, radius: 5, label: '2s: 2 mistakes', x: 100, y: 20 },
      { second: 3, radius: 4, label: '3s: 1 mistake', x: 200, y: 0 },
    ]);
    expect(layout.gridLines.map(({ wpm }) => wpm)).toEqual([0, 20, 40, 60, 80]);
    expect(layout.gridLines[4]?.y).toBe(0);
    expect(layout.timeLabels).toEqual([{ second: 1, x: 0 }]);
  });

  it('labels every 10 seconds', () => {
    const long = buildChartPoints([{ at: 0, correctChars: 50, mistakes: 0 }], 30_000);
    expect(buildChartLayout(long).timeLabels.map(({ second }) => second)).toEqual([1, 10, 20, 30]);
  });
});

describe('mistake dots', () => {
  it('grow with the mistakes up to a limit', () => {
    expect(mistakeDotRadius(1)).toBe(4);
    expect(mistakeDotRadius(3)).toBe(6);
    expect(mistakeDotRadius(10)).toBe(6);
  });

  it('labels one mistake in the singular and more in the plural', () => {
    expect(mistakeLabel(4, 1)).toBe('4s: 1 mistake');
    expect(mistakeLabel(4, 2)).toBe('4s: 2 mistakes');
  });
});

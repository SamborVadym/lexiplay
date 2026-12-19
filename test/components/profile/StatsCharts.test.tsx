import { render, screen } from '@testing-library/react';
import { ActivityGrid } from '../../../src/components/profile/ActivityGrid';
import { SpeedChart } from '../../../src/components/profile/SpeedChart';
import { LanguageContext } from '../../../src/hooks/useI18n';
import { activityDays, speedChart } from '../../../src/utils/activity';
import { TEST } from '../../mocks/results';

const NOW = new Date('2026-12-16T15:00:00');
const at = (day: string) => ({ playedAt: new Date(`${day}T12:00:00`).toISOString() });

describe('the speed chart', () => {
  it('shows the summary, the scale, the dates and a dot per test', () => {
    const chart = speedChart([
      { ...TEST, playedAt: '2026-12-14T10:00:00Z', wpm: 30 },
      { ...TEST, playedAt: '2026-12-16T10:00:00Z', wpm: 52.5 },
    ]);
    const { container } = render(<SpeedChart chart={chart} />);
    expect(screen.getByText('Typing speed went from 30 to 52.5 wpm')).toBeInTheDocument();
    expect(screen.getAllByText('52.5 wpm')).toHaveLength(2);
    expect(screen.getByText('41 wpm')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByText('Dec 14')).toBeInTheDocument();
    expect(container.querySelector('[title="Dec 16: 52.5 wpm"]')).toBeInTheDocument();
  });
});

describe('the activity grid', () => {
  it('names months and weekdays, shades played days and leaves the rest of this week empty', () => {
    const days = activityDays([at('2026-12-16'), at('2026-12-16'), at('2026-12-01')], NOW);
    const { container } = render(<ActivityGrid days={days} />);
    expect(screen.getByText('Days played in the last 12 weeks: 2 · Results: 3')).toBeInTheDocument();
    expect(screen.getByText('Dec')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(container.querySelector('[title="December 16 · Results: 2"]')).toHaveClass('bg-emerald-500/60');
    expect(container.querySelector('[title="December 15 · Results: 0"]')).toHaveClass('bg-slate-700/70');
    expect(container.querySelector('[title^="December 17"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[title]')).toHaveLength(80);
  });

  it('speaks Ukrainian', () => {
    render(
      <LanguageContext value="uk">
        <ActivityGrid days={activityDays([at('2026-12-16')], NOW)} />
      </LanguageContext>,
    );
    expect(screen.getByText('Днів із грою за 12 тижнів: 1 · Результатів: 1')).toBeInTheDocument();
    expect(screen.getByText('Менше')).toBeInTheDocument();
  });
});

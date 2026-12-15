import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsButton } from '../../../../src/games/word-builder/components/SettingsButton';
import { defaultTranslate } from '../../../../src/games/word-builder/utils/i18n';
import { LEVELS } from '../../../../src/games/word-builder/utils/learner';
import { SettingsScreen } from '../../../../src/games/word-builder/components/SettingsScreen';

describe('SettingsButton', () => {
  it('opens settings', async () => {
    const onClick = jest.fn();
    render(<SettingsButton disabled={false} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('shows that settings are open, and offers to close them', () => {
    const { rerender } = render(<SettingsButton disabled={false} open onClick={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Settings' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('title', 'Close settings');
    rerender(<SettingsButton disabled={false} onClick={jest.fn()} />);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('title', 'Settings');
  });

  it('is disabled while a round is running', () => {
    render(<SettingsButton disabled onClick={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Settings' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('title', 'Finish the round to change settings');
  });
});

describe('SettingsScreen', () => {
  const settings = { durationMinutes: 3, minWordLength: 3, animations: true, sound: false, level: 'intermediate' } as const;

  it('shows the current values', () => {
    render(<SettingsScreen settings={settings} onChange={jest.fn()} onBack={jest.fn()} />);
    expect(screen.getByRole('combobox', { name: 'Round length' })).toHaveValue('3');
    expect(screen.getByRole('combobox', { name: 'Minimum word length' })).toHaveValue('3');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      '1 minute',
      '3 minutes',
      '5 minutes',
      '3 letters',
      '4 letters',
      '5 letters',
      ...LEVELS.map(({ value }) => defaultTranslate(`level.${value}`)),
    ]);
    expect(screen.getByRole('combobox', { name: /English level/ })).toHaveValue('intermediate');
  });

  it('reports a duration change, and going back', async () => {
    const onChange = jest.fn();
    const onBack = jest.fn();
    const user = userEvent.setup();
    render(<SettingsScreen settings={settings} onChange={onChange} onBack={onBack} />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Round length' }), '5');
    expect(onChange).toHaveBeenCalledWith({ durationMinutes: 5 });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Minimum word length' }), '4');
    expect(onChange).toHaveBeenCalledWith({ minWordLength: 4 });
    await user.selectOptions(screen.getByRole('combobox', { name: /English level/ }), 'beginner');
    expect(onChange).toHaveBeenCalledWith({ level: 'beginner' });
    await user.click(screen.getByRole('button', { name: 'Back to the game' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('switches animations and sound', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(<SettingsScreen settings={settings} onChange={onChange} onBack={jest.fn()} />);
    expect(screen.getByRole('switch', { name: /Animations/ })).toBeChecked();
    expect(screen.getByRole('switch', { name: /Sound/ })).not.toBeChecked();
    await user.click(screen.getByRole('switch', { name: /Animations/ }));
    expect(onChange).toHaveBeenCalledWith({ animations: false });
    await user.click(screen.getByRole('switch', { name: /Sound/ }));
    expect(onChange).toHaveBeenCalledWith({ sound: true });
    expect(screen.getByText('Your settings and progress are kept until you close this tab.')).toBeInTheDocument();
  });
});

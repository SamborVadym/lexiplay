import { fireEvent, render, screen } from '@testing-library/react';
import { Select, TextInput } from '../../src/components/Field';
import { Alert } from '../../src/components/Alert';
import { Chip } from '../../src/components/Chip';

describe('TextInput and Select', () => {
  it('pass props through and share the field look', () => {
    const onChange = jest.fn();
    render(
      <>
        <TextInput aria-label="name" onChange={onChange} />
        <Select aria-label="level" tone="raised" defaultValue="b">
          <option value="a">A</option>
          <option value="b">B</option>
        </Select>
      </>,
    );
    fireEvent.change(screen.getByLabelText('name'), { target: { value: 'x' } });
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByLabelText('name').className).toContain('h-11');
    expect(screen.getByLabelText('level')).toHaveValue('b');
    expect(screen.getByLabelText('level').className).toContain('bg-slate-800');
  });
});

describe('Chip', () => {
  it('shows its state in aria-pressed and is clickable', () => {
    const onClick = jest.fn();
    render(<Chip active onClick={onClick}>Today</Chip>);
    const chip = screen.getByRole('button', { name: 'Today' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(chip.className).toContain('bg-amber-400');
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalled();
  });

  it('looks quiet when it is not active', () => {
    render(<Chip active={false}>Week</Chip>);
    expect(screen.getByRole('button', { name: 'Week' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Alert', () => {
  it('is an alert with an optional id and extra classes', () => {
    render(<Alert id="e" className="mt-3">Oops</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('id', 'e');
    expect(alert.className).toContain('mt-3');
    expect(alert.className).toContain('text-rose-400');
  });

  it('works without extras', () => {
    render(<Alert>Plain</Alert>);
    expect(screen.getByRole('alert')).toHaveTextContent('Plain');
  });
});

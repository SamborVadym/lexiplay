import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { Button, ButtonLink } from '../../src/components/Button';

describe('Button', () => {
  it('is a plain button that does not submit by default', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick} variant="secondary" size="sm">Go</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain('btn-secondary');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalled();
  });

  it('can be a submit button', () => {
    render(<Button type="submit">Add</Button>);
    expect(screen.getByRole('button', { name: 'Add' })).toHaveAttribute('type', 'submit');
  });
});

describe('ButtonLink', () => {
  it('is a link with the button look', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/stats" fullWidth>Stats</ButtonLink>
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Stats' });
    expect(link).toHaveAttribute('href', '/stats');
    expect(link.className).toContain('w-full');
  });
});

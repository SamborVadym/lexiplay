import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { HomeButton } from '../../src/components/HomeButton';

describe('HomeButton', () => {
  it('links to the home page', () => {
    render(
      <MemoryRouter>
        <HomeButton />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  });
});

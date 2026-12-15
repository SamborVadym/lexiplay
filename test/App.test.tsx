import { render, screen } from '@testing-library/react';
import { App } from '../src/App';

it('renders the app', () => {
  render(<App />);
  expect(screen.getByText('Lexiplay')).toBeInTheDocument();
});

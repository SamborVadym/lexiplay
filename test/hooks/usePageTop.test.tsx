import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { Link, MemoryRouter, Outlet, Route, Routes, useNavigate, useSearchParams } from 'react-router';
import { usePageTop } from '../../src/hooks/usePageTop';

const Frame = () => {
  const mainRef = useRef<HTMLElement>(null);
  usePageTop(mainRef);
  return (
    <>
      <nav>
        <Link to="/profile">Profile</Link>
        <Link to="/?filter=waiting">Filter</Link>
        <Link to="/profile#data">Your data</Link>
        <Link to="/game">Game</Link>
      </nav>
      <main ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
};

/** A page that focuses its own input when it opens, like a game. */
const GamePage = () => (
  <input aria-label="answer" ref={(input) => input?.focus()} />
);

const BackButton = () => {
  const navigate = useNavigate();
  return <button type="button" onClick={() => void navigate(-1)}>Back</button>;
};

const HomePage = () => {
  const [params] = useSearchParams();
  return <p>Home page {params.get('filter')}</p>;
};

// The app's own kind of router: BrowserRouter in the browser, MemoryRouter here.
const renderApp = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Frame />}>
          <Route index element={<HomePage />} />
          <Route path="profile" element={<BackButton />} />
          <Route path="game" element={<GamePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

let scrollTo: jest.Mock;
beforeEach(() => {
  scrollTo = jest.fn();
  window.scrollTo = scrollTo;
});

describe('usePageTop', () => {
  it('leaves the first page where the browser opened it', () => {
    renderApp();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.body).toHaveFocus();
  });

  it('opens a new page at the top and moves focus to main', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('link', { name: 'Profile' }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('keeps the focus a new page gave itself', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('link', { name: 'Game' }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(screen.getByRole('textbox', { name: 'answer' })).toHaveFocus();
  });

  it('leaves back and forward to the browser', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('link', { name: 'Profile' }));
    scrollTo.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText(/Home page/)).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('stays put when only the query string changes', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('link', { name: 'Filter' }));
    expect(screen.getByText('Home page waiting')).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves a link to an anchor to the browser', async () => {
    renderApp();
    await userEvent.click(screen.getByRole('link', { name: 'Your data' }));
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

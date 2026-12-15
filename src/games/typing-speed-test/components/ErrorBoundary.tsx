import { Component, type ReactNode } from 'react';
import type { Translate } from '../types/i18n';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** The game's translator (a class component can't use the hook). */
  t: Translate;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Shows a message instead of a blank page when something crashes while rendering. React itself logs the error. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center text-slate-200">
        <h1 className="text-2xl font-bold text-amber-400">{this.props.t('crash.title')}</h1>
        <p className="text-slate-400">{this.props.t('crash.text')}</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="rounded-md bg-amber-400 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-300 focus:outline-2 focus:outline-offset-2 focus:outline-amber-400"
        >
          {this.props.t('crash.retry')}
        </button>
      </div>
    );
  }
}

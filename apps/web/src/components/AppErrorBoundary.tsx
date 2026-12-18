import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './ui/Button';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App render error', error.message, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="panel app-error-boundary" role="alert">
        <h1>Something went wrong</h1>
        <p className="muted">
          This screen hit an unexpected error. Your account data on the server is unchanged. Reload
          to continue.
        </p>
        <Button type="button" onClick={() => window.location.assign('/app')}>
          Reload app
        </Button>
      </section>
    );
  }
}

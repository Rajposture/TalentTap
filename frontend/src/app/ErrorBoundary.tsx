import { AlertCircle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error interrupted this screen.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[TalentTap ErrorBoundary]', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetStorage = () => {
    try {
      window.localStorage.removeItem('talenttap.workspace.v1');
    } catch {
      // Ignore storage access failure during recovery
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
          <div
            role="alert"
            className="surface-content flex max-w-md flex-col items-start gap-4 rounded-[16px] p-6"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-status-rejected-border bg-status-rejected-bg text-status-rejected-fg">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-ink">Something went wrong</h1>
              <p className="mt-1 text-sm text-ink-secondary">{this.state.errorMessage}</p>
              <p className="mt-2 text-xs text-ink-secondary">
                Reload the page to retry, or reset local sample data if saved browser data was
                corrupted.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="md" onClick={this.handleReload}>
                Reload workspace
              </Button>
              <Button variant="tactile" size="md" onClick={this.handleResetStorage}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset sample data</span>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

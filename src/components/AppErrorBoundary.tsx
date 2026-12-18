import { Component, ErrorInfo, ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
  title?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Safety net error boundary so an unexpected runtime render error in a child
 * component never turns the entire application into a blank white screen.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application render error:', error, info.componentStack);
  }

  private handleTryRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh bg-slate-50 text-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 text-center shadow-lg space-y-4">
          <h1 className="text-xl font-extrabold text-slate-900">
            {this.props.title ?? 'Something went wrong'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            A screen encountered an unexpected error. Your game data was not deleted.
          </p>
          {this.state.errorMessage && (
            <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-mono text-slate-700 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleTryRecover}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 min-h-[44px] rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Home, RefreshCw } from 'lucide-react';
import { resetFailedLazyModules } from '../utils/retryableLazy.ts';

export interface StudioErrorBoundaryProps {
  resetKey: string;
  onGoHome?: () => void;
  silent?: boolean;
  children: ReactNode;
}

interface StudioErrorBoundaryState {
  error: unknown;
}

const CHUNK_ERROR_PATTERNS = [
  /ChunkLoadError/i,
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Unable to preload CSS/i,
  /Failed to load module script/i,
  /not a valid JavaScript MIME type/i,
  /disallowed MIME type/i,
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'string') {
    return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(error));
  }
  if (typeof error === 'object') {
    const candidate = error as { name?: unknown; message?: unknown };
    const name = typeof candidate.name === 'string' ? candidate.name : '';
    const message = typeof candidate.message === 'string' ? candidate.message : '';
    return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(name) || pattern.test(message));
  }
  return false;
}

export class StudioErrorBoundary extends Component<StudioErrorBoundaryProps, StudioErrorBoundaryState> {
  state: StudioErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): StudioErrorBoundaryState {
    return { error };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Privacy-first: never send errors to external telemetry or client storage.
  }

  componentDidUpdate(prevProps: StudioErrorBoundaryProps) {
    if (this.state.error !== null && prevProps.resetKey !== this.props.resetKey) {
      resetFailedLazyModules();
      this.setState({ error: null });
    }
  }

  componentWillUnmount() {
    if (this.state.error !== null) {
      resetFailedLazyModules();
    }
  }

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleRetry = () => {
    resetFailedLazyModules();
    this.setState({ error: null });
  };

  private handleGoHome = () => {
    resetFailedLazyModules();
    this.setState({ error: null });
    this.props.onGoHome?.();
  };

  render() {
    const { error } = this.state;
    if (error === null) {
      return this.props.children;
    }

    if (this.props.silent) {
      return null;
    }

    const chunkError = isChunkLoadError(error);

    return (
      <main className="mx-auto max-w-2xl px-3 py-8 sm:px-5 sm:py-12">
        <section
          role="alert"
          className="studio-card flex flex-col items-center rounded-3xl p-6 text-center sm:p-8"
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300 bg-amber-50 text-amber-800 shadow-2xs"
            aria-hidden="true"
          >
            <RefreshCw className="h-5 w-5" />
          </span>

          <h1 className="mt-4 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
            {chunkError ? 'This lesson needs a quick refresh' : 'Something went wrong loading this page'}
          </h1>

          <p className="mt-2 max-w-lg text-sm font-medium leading-relaxed text-[var(--ink-muted)]">
            {chunkError
              ? 'A newer version of Elementary Math may have just been published, or the connection briefly dropped. Reload the page to open this studio.'
              : 'No student data was saved or lost. Reload the page or head back to All Grades to keep learning.'}
          </p>

          <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-teal-800 sm:w-auto"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reload Page</span>
            </button>

            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-4 py-2 text-sm font-extrabold text-[var(--ink)] shadow-2xs transition hover:bg-[var(--surface-strip)] sm:w-auto"
            >
              <span>Try Again</span>
            </button>

            {this.props.onGoHome && (
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-4 py-2 text-sm font-extrabold text-[var(--ink-muted)] shadow-2xs transition hover:bg-[var(--surface-strip)] sm:w-auto"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Back to All Grades</span>
              </button>
            )}
          </div>
        </section>
      </main>
    );
  }
}

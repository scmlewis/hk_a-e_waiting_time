import { Component, type ErrorInfo, type ReactNode } from 'react'
import { trackError } from '../services/telemetry'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    void trackError(error, {
      area: 'react_error_boundary',
      componentStack: info.componentStack,
    })
  }

  handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--ink-primary)]">
        <div className="w-full max-w-md border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[4px_4px_0px_var(--accent-signal)]">
          <div className="mb-3 inline-flex bg-[var(--accent-signal)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
            SYSTEM RECOVERY / 系統恢復
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            應用程式發生預期外的錯誤。如屬危急醫療情況，請立即致電 999。
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            An unexpected display error occurred. For life-threatening emergencies, call 999 immediately.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href="tel:999"
              className="inline-flex min-h-11 flex-1 items-center justify-center bg-[var(--accent-signal)] px-4 py-2 font-mono text-xs font-bold text-white transition-colors hover:bg-[var(--accent-signal-hover)]"
            >
              CALL 999 / 致電 999
            </a>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              Reload / 重新載入
            </button>
          </div>
        </div>
      </div>
    )
  }
}

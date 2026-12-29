import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export type SnackbarType = 'info' | 'error' | 'warning'

interface SnackbarProps {
  message: string
  type: SnackbarType
  visible: boolean
  onDismiss: () => void
}

const typeStyles: Record<SnackbarType, { bg: string; text: string; border: string; icon: string }> = {
  info: {
    bg: 'bg-[var(--bg-surface-subtle)]',
    text: 'text-[var(--ink-primary)]',
    border: 'border-[var(--border-subtle)]',
    icon: '',
  },
  error: {
    bg: 'bg-[var(--status-long-bg)]',
    text: 'text-[var(--status-long)]',
    border: 'border-[var(--status-long)]',
    icon: '',
  },
  warning: {
    bg: 'bg-[var(--bg-surface-subtle)]',
    text: 'text-[var(--ink-primary)]',
    border: 'border-[var(--status-moderate)]',
    icon: '',
  },
}

export function Snackbar({ message, type, visible, onDismiss }: SnackbarProps) {
  const [exiting, setExiting] = useState(false)
  const [prevVisible, setPrevVisible] = useState(visible)

  if (visible !== prevVisible) {
    setPrevVisible(visible)
    setExiting(!visible)
  }

  useEffect(() => {
    if (!exiting) return
    const timer = setTimeout(() => setExiting(false), 150)
    return () => clearTimeout(timer)
  }, [exiting])

  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => onDismiss(), 4000)
    return () => clearTimeout(timer)
  }, [visible, onDismiss])

  if (!visible && !exiting) return null

  const styles = typeStyles[type]

  return (
    <div
      className={`fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 md:bottom-8`}
      aria-live="polite"
    >
      <div
        className={`flex items-center gap-3 border px-4 py-3 text-sm font-medium ${styles.bg} ${styles.text} ${styles.border} ${
          visible ? 'snack-enter' : 'snack-exit'
        }`}
        style={{ maxWidth: 560 }}
      >
        {type === 'error' && <Icon name="info" className="h-4 w-4 shrink-0" strokeWidth={2.5} />}
        {type === 'warning' && <Icon name="info" className="h-4 w-4 shrink-0 text-[var(--status-moderate)]" strokeWidth={2.5} />}
        <span className="flex-1">{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
          aria-label="Dismiss"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

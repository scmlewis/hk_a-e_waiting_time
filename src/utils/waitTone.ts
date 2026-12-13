import type { WaitStatus } from '../types/ae'

export function getWaitingTimeTone(waitStatus: WaitStatus, _isDark?: boolean): string {
  void _isDark
  return {
    short: 'text-[var(--status-short)]',
    moderate: 'text-[var(--status-moderate)]',
    long: 'text-[var(--status-long)]',
    unknown: 'text-[var(--status-unknown)]',
  }[waitStatus]
}

export function getWaitingTimeBg(waitStatus: WaitStatus, _isDark?: boolean): string {
  void _isDark
  return {
    short: 'bg-[var(--status-short-bg)]',
    moderate: 'bg-[var(--status-moderate-bg)]',
    long: 'bg-[var(--status-long-bg)]',
    unknown: 'bg-[var(--status-unknown-bg)]',
  }[waitStatus]
}

export function getWaitingTimeBorder(waitStatus: WaitStatus, _isDark?: boolean): string {
  void _isDark
  return {
    short: 'border-[var(--status-short)]',
    moderate: 'border-[var(--status-moderate)]',
    long: 'border-[var(--status-long)]',
    unknown: 'border-[var(--status-unknown)]',
  }[waitStatus]
}

export function getWaitingTimeBorderColor(waitStatus: WaitStatus, _isDark?: boolean): string {
  void _isDark
  return {
    short: 'border-l-[var(--status-short)]',
    moderate: 'border-l-[var(--status-moderate)]',
    long: 'border-l-[var(--status-long)]',
    unknown: 'border-l-[var(--status-unknown)]',
  }[waitStatus]
}

export function getWaitingTimeDot(waitStatus: WaitStatus): string {
  return {
    short: 'bg-[var(--status-short)]',
    moderate: 'bg-[var(--status-moderate)]',
    long: 'bg-[var(--status-long)]',
    unknown: 'bg-[var(--status-unknown)]',
  }[waitStatus]
}

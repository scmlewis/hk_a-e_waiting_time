import type { AppLabels, LanguageMode } from '../constants/labels'
import { formatCountdown } from '../utils/time'
import { Icon } from './Icon'

export type AppView = 'wait-times' | 'overview' | 'map'

interface AppHeaderProps {
  labels: AppLabels
  languageMode: LanguageMode
  isDark: boolean
  loading: boolean
  isRefreshing: boolean
  activeView: AppView
  sourceUpdateTime: string
  countdownSeconds: number
  isStale: boolean
  toggleLanguageMode: () => void
  toggleThemeMode: () => void
  loadData: () => Promise<void>
  handleViewChange: (view: AppView) => void
}

export function AppHeader({
  labels,
  languageMode,
  isDark,
  loading,
  isRefreshing,
  activeView,
  sourceUpdateTime,
  countdownSeconds,
  isStale,
  toggleLanguageMode,
  toggleThemeMode,
  loadData,
  handleViewChange,
}: AppHeaderProps) {
  const isZh = languageMode === 'zh-HK'

  return (
    <header className="border-b-2 border-[var(--border-strong)] bg-[var(--bg-canvas)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-3 md:px-6">
        {/* Top instrument row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--accent-signal)] text-white font-mono text-base font-black"
              aria-hidden="true"
            >
              +
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
                {isZh ? '香港急症室即時決策' : 'HK A&E Dispatch'}
              </h1>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                <span className="truncate">
                  {sourceUpdateTime || labels.lastUpdated.unknownTimestamp}
                </span>
                <span>·</span>
                <span className="text-[var(--accent-signal)] font-semibold tabular-nums">
                  {formatCountdown(countdownSeconds)}
                </span>
                {isStale && (
                  <span className="bg-[var(--status-moderate-bg)] px-1 text-[var(--status-moderate)] font-bold">
                    {isZh ? '資料偏舊' : 'STALE'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Desktop view switcher */}
            <nav
              className="hidden items-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:flex"
              role="tablist"
              aria-label="Main views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'wait-times'}
                onClick={() => handleViewChange('wait-times')}
                className={`cursor-pointer px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeView === 'wait-times'
                    ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {isZh ? '決策主頁' : 'Decide'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'map'}
                onClick={() => handleViewChange('map')}
                className={`cursor-pointer border-x border-[var(--border-subtle)] px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeView === 'map'
                    ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {labels.viewMap}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'overview'}
                onClick={() => handleViewChange('overview')}
                className={`cursor-pointer px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeView === 'overview'
                    ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {isZh ? '分流指南' : 'Triage Guide'}
              </button>
            </nav>

            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={isDark ? labels.themeLight : labels.themeDark}
              title={isDark ? (isZh ? '切換日間高對比模式' : 'Switch to Daylight Mode') : (isZh ? '切換夜間值守模式' : 'Switch to Night Watch')}
              className="tactile-press inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] md:h-9 md:w-9"
            >
              <Icon name={isDark ? 'sun' : 'moon'} className="h-4 w-4" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={toggleLanguageMode}
              className="tactile-press inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] md:h-9 md:min-w-0"
              aria-label={`${labels.languageTraditionalChinese} / ${labels.languageEnglish}`}
              aria-pressed={languageMode === 'zh-HK'}
            >
              <span>{languageMode === 'en' ? '繁' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading || isRefreshing}
              aria-label={labels.refreshNow}
              className="tactile-press hidden h-9 cursor-pointer items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40 sm:inline-flex"
            >
              <Icon name="refresh" className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} strokeWidth={2.2} />
              <span className="hidden xl:inline">{isRefreshing ? labels.refreshing : labels.refreshNow}</span>
            </button>

            <a
              href="tel:999"
              className="tactile-press inline-flex h-11 items-center gap-1 bg-[var(--accent-signal)] px-3 font-mono text-xs font-bold text-white transition-colors hover:bg-[var(--accent-signal-hover)] md:h-9 md:px-2.5"
              aria-label={labels.callEmergencyNow}
            >
              <Icon name="phone" className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>999</span>
            </a>
          </div>
        </div>

        {/* Mobile view switcher */}
        <div className="grid grid-cols-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden">
          <button
            type="button"
            onClick={() => handleViewChange('wait-times')}
            className={`min-h-11 py-2 text-xs font-bold transition-colors ${
              activeView === 'wait-times'
                ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            {isZh ? '決策主頁' : 'Decide'}
          </button>
          <button
            type="button"
            onClick={() => handleViewChange('map')}
            className={`min-h-11 border-x border-[var(--border-subtle)] py-2 text-xs font-bold transition-colors ${
              activeView === 'map'
                ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            {labels.viewMap}
          </button>
          <button
            type="button"
            onClick={() => handleViewChange('overview')}
            className={`min-h-11 py-2 text-xs font-bold transition-colors ${
              activeView === 'overview'
                ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            {isZh ? '分流指南' : 'Guide'}
          </button>
        </div>
      </div>
    </header>
  )
}

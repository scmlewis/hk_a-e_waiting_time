import type { AppView } from './AppHeader'
import type { AppLabels } from '../constants/labels'
import type { SortMode } from '../utils/sort'
import { Icon } from './Icon'

interface ClusterOption {
  value: string
  label: string
}

interface MobileBottomControlsProps {
  activeView: AppView
  labels: AppLabels
  searchValue: string
  selectedCluster: string
  clusterOptions: ClusterOption[]
  activeClusterLabel: string
  effectiveSortMode: SortMode
  isNearestSortAvailable: boolean
  sortLabelMap: Record<SortMode, string>
  loading: boolean
  isRefreshing: boolean
  showScrollTop: boolean
  isFilterSheetOpen: boolean
  isSortSheetOpen: boolean
  onSearchChange: (value: string) => void
  onClusterChange: (value: string) => void
  onSortModeChange: (mode: SortMode) => void
  onRefresh: () => void
  onSetFilterSheetOpen: (open: boolean) => void
  onSetSortSheetOpen: (open: boolean) => void
}

export function MobileBottomControls({
  activeView,
  labels,
  searchValue,
  selectedCluster,
  clusterOptions,
  activeClusterLabel,
  effectiveSortMode,
  isNearestSortAvailable,
  sortLabelMap,
  loading,
  isRefreshing,
  showScrollTop,
  isFilterSheetOpen,
  isSortSheetOpen,
  onSearchChange,
  onClusterChange,
  onSortModeChange,
  onRefresh,
  onSetFilterSheetOpen,
  onSetSortSheetOpen,
}: MobileBottomControlsProps) {
  const hasOverlayOpen = isFilterSheetOpen || isSortSheetOpen

  return (
    <>
      {hasOverlayOpen && (
        <div
          className="fixed inset-0 z-[1150] bg-black/50 md:hidden"
          onClick={() => {
            onSetFilterSheetOpen(false)
            onSetSortSheetOpen(false)
          }}
          aria-hidden="true"
        />
      )}

      {(activeView === 'wait-times' || activeView === 'map') && (
        <div
          className={`fixed inset-x-0 bottom-0 z-[1200] border-t-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 transition-transform duration-200 md:hidden ${
            isFilterSheetOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
          role="dialog"
          aria-modal="true"
          aria-hidden={!isFilterSheetOpen}
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {labels.showFiltersSettings}
            </p>
            <button
              type="button"
              onClick={() => onSetFilterSheetOpen(false)}
              className="min-h-10 border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
            >
              {labels.hospitalTable.hide}
            </button>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={labels.filter.searchPlaceholder}
              className="w-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
            />
            {clusterOptions.length > 0 && (
              <select
                value={selectedCluster}
                onChange={(event) => onClusterChange(event.target.value)}
                className="w-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--ink-primary)]"
              >
                <option value="">{labels.filter.allClusters}</option>
                {clusterOptions.map((cluster) => (
                  <option key={cluster.value} value={cluster.value}>
                    {cluster.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {activeView === 'wait-times' && (
        <div
          className={`fixed inset-x-0 bottom-0 z-[1200] border-t-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 transition-transform duration-200 md:hidden ${
            isSortSheetOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
          role="dialog"
          aria-modal="true"
          aria-hidden={!isSortSheetOpen}
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              {labels.quickSort}
            </p>
            <button
              type="button"
              onClick={() => onSetSortSheetOpen(false)}
              className="min-h-10 border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
            >
              {labels.hospitalTable.hide}
            </button>
          </div>
          <div className="grid gap-2">
            {(['fastest', 'waiting', 'nearest', 'name'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                disabled={mode === 'nearest' && !isNearestSortAvailable}
                onClick={() => {
                  onSortModeChange(mode)
                  onSetSortSheetOpen(false)
                }}
                className={`w-full border px-4 py-3 text-left text-sm font-bold disabled:opacity-40 ${
                  effectiveSortMode === mode
                    ? 'border-[var(--border-strong)] bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                    : 'border-[var(--border-subtle)] text-[var(--ink-primary)]'
                }`}
              >
                {sortLabelMap[mode]}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeView === 'wait-times' && (
        <div
          className={`fixed inset-x-0 bottom-0 z-[600] border-t-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 pt-2.5 pb-6 transition-transform duration-200 md:hidden ${
            hasOverlayOpen ? 'translate-y-full' : 'translate-y-0'
          }`}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading || isRefreshing}
              className="flex min-h-11 min-w-[3rem] items-center justify-center border border-[var(--border-strong)] text-[var(--ink-primary)]"
              aria-label={labels.refreshNow}
            >
              <Icon name="refresh" className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                onSetFilterSheetOpen(false)
                onSetSortSheetOpen(true)
              }}
              className="min-h-11 flex-1 border border-[var(--border-subtle)] px-3 py-1.5 text-left"
            >
              <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-[var(--ink-muted)]">
                {labels.quickSort}
              </div>
              <div className="truncate text-xs font-bold text-[var(--ink-primary)]">
                {sortLabelMap[effectiveSortMode]}
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                onSetSortSheetOpen(false)
                onSetFilterSheetOpen(!isFilterSheetOpen)
              }}
              className="min-h-11 flex-1 border border-[var(--border-subtle)] px-3 py-1.5 text-left"
            >
              <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-[var(--ink-muted)]">
                {labels.quickFilter}
              </div>
              <div className="truncate text-xs font-bold text-[var(--ink-primary)]">
                {activeClusterLabel}
              </div>
            </button>
          </div>
        </div>
      )}

      {activeView === 'wait-times' && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className={`fixed bottom-24 right-4 z-40 flex h-10 w-10 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition-all duration-200 md:hidden ${
            showScrollTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
          }`}
        >
          <Icon name="chevron-down" className="h-4 w-4 -rotate-180" />
        </button>
      )}
    </>
  )
}

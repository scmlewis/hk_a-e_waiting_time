import type { LanguageMode } from '../constants/labels'
import type { SortMode } from '../utils/sort'
import { Icon } from './Icon'

interface ClusterOption {
  value: string
  label: string
}

interface DesktopFilterBarProps {
  languageMode: LanguageMode
  searchValue: string
  selectedCluster: string
  clusterOptions: ClusterOption[]
  clusterLabel: string
  allClustersLabel: string
  effectiveSortMode: SortMode
  isNearestSortAvailable: boolean
  sortLabelMap: Record<SortMode, string>
  onSearchChange: (value: string) => void
  onClusterChange: (value: string) => void
  onSortModeChange: (mode: SortMode) => void
}

export function DesktopFilterBar({
  languageMode,
  searchValue,
  selectedCluster,
  clusterOptions,
  clusterLabel,
  allClustersLabel,
  effectiveSortMode,
  isNearestSortAvailable,
  sortLabelMap,
  onSearchChange,
  onClusterChange,
  onSortModeChange,
}: DesktopFilterBarProps) {
  const isZh = languageMode === 'zh-HK'

  return (
    <section className="instrument-card hidden flex-wrap items-center gap-2.5 p-3 md:flex">
      <div className="relative min-w-[180px] flex-1">
        <input
          type="text"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={isZh ? '搜尋醫院或地區（如：瑪麗、沙田）' : 'Search hospital or district...'}
          className="w-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 pr-8 text-xs font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus-visible:border-[var(--border-strong)] focus-visible:outline-none"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {clusterOptions.length > 0 && (
        <select
          value={selectedCluster}
          onChange={(event) => onClusterChange(event.target.value)}
          aria-label={clusterLabel}
          className="cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] focus-visible:border-[var(--border-strong)] focus-visible:outline-none"
        >
          <option value="">{allClustersLabel}</option>
          {clusterOptions.map((cluster) => (
            <option key={cluster.value} value={cluster.value}>
              {cluster.label}
            </option>
          ))}
        </select>
      )}

      <div className="flex items-center border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        {(['fastest', 'waiting', 'nearest', 'name'] as const).map((mode) => {
          const disabled = mode === 'nearest' && !isNearestSortAvailable
          const active = effectiveSortMode === mode
          return (
            <button
              key={mode}
              type="button"
              disabled={disabled}
              onClick={() => onSortModeChange(mode)}
              className={`cursor-pointer px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                active
                  ? 'bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {sortLabelMap[mode]}
            </button>
          )
        })}
      </div>
    </section>
  )
}

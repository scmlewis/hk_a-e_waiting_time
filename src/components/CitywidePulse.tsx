import type { CitywidePulseStats } from '../utils/decisionEngine'
import { formatMinutesCompact } from '../utils/decisionEngine'
import type { LanguageMode } from '../constants/labels'

interface CitywidePulseProps {
  stats: CitywidePulseStats
  languageMode: LanguageMode
  loading: boolean
}

export function CitywidePulse({ stats, languageMode, loading }: CitywidePulseProps) {
  const isZh = languageMode === 'zh-HK'

  const stressCopy = {
    calm: isZh ? '暢順' : 'CALM',
    moderate: isZh ? '正常' : 'MODERATE',
    elevated: isZh ? '繁忙' : 'ELEVATED',
    surge: isZh ? '爆滿警戒' : 'SURGE',
  }[stats.stressLevel]

  const stressColor =
    stats.stressLevel === 'surge'
      ? 'text-[var(--status-long)] bg-[var(--status-long-bg)] border-[var(--status-long)]/30'
      : stats.stressLevel === 'elevated'
        ? 'text-[var(--status-moderate)] bg-[var(--status-moderate-bg)] border-[var(--status-moderate)]/30'
        : stats.stressLevel === 'moderate'
          ? 'text-[var(--ink-primary)] bg-[var(--bg-surface-subtle)] border-[var(--border-subtle)]'
          : 'text-[var(--status-short)] bg-[var(--status-short-bg)] border-[var(--status-short)]/30'

  if (loading) {
    return (
      <div className="instrument-card p-3 animate-pulse">
        <div className="h-4 w-48 bg-[var(--bg-surface-subtle)]" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="h-8 bg-[var(--bg-surface-subtle)]" />
          <div className="h-8 bg-[var(--bg-surface-subtle)]" />
          <div className="h-8 bg-[var(--bg-surface-subtle)]" />
        </div>
      </div>
    )
  }

  return (
    <section
      aria-label={isZh ? '全港急症室負荷指數' : 'Hong Kong A&E System Pulse'}
      className="instrument-card p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className="pulse-beacon absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{
                backgroundColor:
                  stats.stressLevel === 'surge'
                    ? 'var(--status-long)'
                    : stats.stressLevel === 'elevated'
                      ? 'var(--status-moderate)'
                      : 'var(--status-short)',
              }}
            />
            <span
              className="relative inline-flex h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor:
                  stats.stressLevel === 'surge'
                    ? 'var(--status-long)'
                    : stats.stressLevel === 'elevated'
                      ? 'var(--status-moderate)'
                      : 'var(--status-short)',
              }}
            />
          </span>
          <span className="text-xs font-bold tracking-tight text-[var(--ink-primary)]">
            {isZh ? '全港急症室即時脈搏' : 'HK A&E System Pulse'}
          </span>
          <span className={`border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${stressColor}`}>
            {stressCopy} · {stats.loadPercent}%
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--ink-secondary)]">
          {stats.medianWaitMinutes !== null && (
            <span>
              {isZh ? '中位數 ' : 'MEDIAN '}
              <strong className="text-[var(--ink-primary)]">
                {formatMinutesCompact(stats.medianWaitMinutes, languageMode)}
              </strong>
            </span>
          )}
          {stats.shortestWaitMinutes !== null && stats.longestWaitMinutes !== null && (
            <span className="hidden sm:inline">
              {isZh ? '範圍 ' : 'RANGE '}
              <strong className="text-[var(--ink-primary)]">
                {formatMinutesCompact(stats.shortestWaitMinutes, languageMode)}–
                {formatMinutesCompact(stats.longestWaitMinutes, languageMode)}
              </strong>
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {stats.regions.map((region) => {
          const barColor =
            region.loadPercent >= 75
              ? 'var(--status-long)'
              : region.loadPercent >= 45
                ? 'var(--status-moderate)'
                : 'var(--status-short)'

          return (
            <div key={region.id} className="space-y-1">
              <div className="flex items-baseline justify-between gap-1 text-[11px]">
                <span className="font-semibold text-[var(--ink-primary)] truncate">
                  {isZh ? region.labelZh : region.id === 'nt' ? (
                    <>
                      <span className="sm:hidden">NT</span>
                      <span className="hidden sm:inline">{region.labelEn}</span>
                    </>
                  ) : region.labelEn}
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-secondary)] tabular-nums">
                  {region.avgMinutes !== null ? formatMinutesCompact(region.avgMinutes, languageMode) : '—'}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${region.loadPercent}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

import { useEffect, useRef } from 'react'
import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { LanguageMode } from '../constants/labels'
import type { HospitalDecisionMetrics } from '../utils/decisionEngine'
import { formatMinutesCompact } from '../utils/decisionEngine'
import type { HospitalTrend } from '../utils/trendHistory'
import { HospitalDetails, type HospitalDetailsLabels } from './HospitalDetails'
import { Sparkline } from './Sparkline'
import { deriveWaitStatusFromText } from '../utils/parseWaitTime'
import { formatDistanceKm } from '../utils/distance'
import { getWaitingTimeTone, getWaitingTimeBorderColor, getWaitingTimeBg, getWaitingTimeDot } from '../utils/waitTone'
import { Icon } from './Icon'

type HospitalCardLabels = HospitalDetailsLabels

interface HospitalCardProps {
  isDark: boolean
  labels: HospitalCardLabels
  languageMode: LanguageMode
  hospital: HospitalWaitingTime
  selectedCategory: TriageCategory
  isExpanded: boolean
  isHighlighted?: boolean
  isBest?: boolean
  isPinned?: boolean
  metrics?: HospitalDecisionMetrics
  trend?: HospitalTrend
  onToggleExpanded: () => void
  onTogglePinned?: () => void
  onHoverChange?: (hovering: boolean) => void
}

export function HospitalCard({
  isDark,
  labels,
  languageMode,
  hospital,
  selectedCategory,
  isExpanded,
  isHighlighted = false,
  isBest = false,
  isPinned = false,
  metrics,
  trend,
  onToggleExpanded,
  onTogglePinned,
  onHoverChange,
}: HospitalCardProps) {
  const isZh = languageMode === 'zh-HK'
  const selectedTriage = hospital.triage[selectedCategory]
  const detailsId = `hospital-details-${hospital.hospitalName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const cardRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (isExpanded && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 150)
    }
  }, [isExpanded])

  const statusLabel =
    selectedTriage.waitStatus === 'short'
      ? labels.shortWait
      : selectedTriage.waitStatus === 'moderate'
        ? labels.moderateWait
        : selectedTriage.waitStatus === 'long'
          ? labels.longWait
          : labels.unknownWait

  const deltaVsMedian = metrics?.deltaVsMedianMinutes ?? null

  return (
    <article
      ref={cardRef}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      className={`enter-fade-up border border-l-[4px] p-3 sm:p-3.5 transition-colors duration-150 motion-reduce:transition-none ${getWaitingTimeBorderColor(
        selectedTriage.waitStatus,
        isDark,
      )} ${
        isExpanded || isHighlighted
          ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          className="flex min-w-0 flex-1 cursor-pointer items-start justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
        >
          <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-bold tracking-tight text-[var(--ink-primary)] sm:text-[15px]">
              {hospital.hospitalName}
            </h3>
            {isBest && (
              <span className="bg-[var(--accent-signal)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                {isZh ? '最快' : 'BEST'}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--ink-secondary)]">
            <span>{hospital.details.district}</span>
            {typeof hospital.distanceKm === 'number' && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Icon name="map-pin" className="h-3 w-3" strokeWidth={2} />
                {formatDistanceKm(hospital.distanceKm, languageMode)}
                {metrics?.travelMinutes !== null && metrics?.travelMinutes !== undefined && (
                  <span className="text-[var(--ink-primary)] font-semibold">
                    (~{formatMinutesCompact(metrics.travelMinutes, languageMode)})
                  </span>
                )}
              </span>
            )}
            {deltaVsMedian !== null && Math.abs(deltaVsMedian) >= 30 && (
              <span
                className={`font-mono text-[10px] font-semibold ${
                  deltaVsMedian < 0 ? 'text-[var(--status-short)]' : 'text-[var(--status-long)]'
                }`}
              >
                {deltaVsMedian < 0
                  ? isZh
                    ? `比全港快 ${formatMinutesCompact(Math.abs(deltaVsMedian), languageMode)}`
                    : `${formatMinutesCompact(Math.abs(deltaVsMedian), languageMode)} faster than avg`
                  : isZh
                    ? `比全港慢 ${formatMinutesCompact(deltaVsMedian, languageMode)}`
                    : `+${formatMinutesCompact(deltaVsMedian, languageMode)} vs avg`}
              </span>
            )}
          </div>
        </div>

          <div className="shrink-0 text-right">
            <div className="flex items-center justify-end gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${getWaitingTimeBg(
                  selectedTriage.waitStatus,
                  isDark,
                )} ${getWaitingTimeTone(selectedTriage.waitStatus, isDark)}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${getWaitingTimeDot(selectedTriage.waitStatus)}`} />
                {statusLabel}
              </span>
              <span
                className={`font-mono text-base font-bold tabular-nums tracking-tight ${getWaitingTimeTone(
                  selectedTriage.waitStatus,
                  isDark,
                )}`}
              >
                {selectedTriage.waitingTimeText}
              </span>
            </div>

            <div className="mt-1 flex items-center justify-end gap-2">
              {selectedTriage.upperBoundText && (
                <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {isZh ? '多數 ' : '95% '}
                  <span
                    className={`font-semibold ${getWaitingTimeTone(
                      selectedTriage.upperBoundWaitStatus ??
                        deriveWaitStatusFromText(selectedTriage.upperBoundText, selectedTriage.waitStatus),
                      isDark,
                    )}`}
                  >
                    {selectedTriage.upperBoundText}
                  </span>
                </span>
              )}

              {metrics?.totalMinutes !== null &&
                metrics?.totalMinutes !== undefined &&
                metrics?.travelMinutes !== null &&
                metrics?.travelMinutes !== undefined && (
                  <span className="font-mono text-[11px] font-bold text-[var(--ink-primary)] tabular-nums">
                    {isZh ? '總計 ' : 'Total '}~{formatMinutesCompact(metrics.totalMinutes, languageMode)}
                  </span>
                )}
            </div>

            {trend && trend.series.length >= 2 && (
              <div className="mt-1 flex items-center justify-end gap-1.5">
                <Sparkline series={trend.series} direction={trend.direction} />
                {trend.direction !== 'steady' && trend.deltaMinutes !== null && (
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      trend.direction === 'rising' ? 'text-[var(--status-long)]' : 'text-[var(--status-short)]'
                    }`}
                  >
                    {trend.direction === 'rising' ? '↑' : '↓'}
                    {Math.abs(trend.deltaMinutes)}m
                  </span>
                )}
              </div>
            )}
          </div>
        </button>

        <div className="flex shrink-0 flex-col items-center gap-1.5 pt-0.5">
          {onTogglePinned && (
            <button
              type="button"
              onClick={onTogglePinned}
              aria-label={isPinned ? (isZh ? '取消置頂' : 'Unpin hospital') : (isZh ? '置頂監察' : 'Pin to watchlist')}
              aria-pressed={isPinned}
              className={`cursor-pointer p-1 transition-colors ${
                isPinned
                  ? 'text-[var(--accent-signal)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon name="pin" className="h-3.5 w-3.5" strokeWidth={isPinned ? 2.6 : 1.8} />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={
              isExpanded
                ? isZh
                  ? '收起詳情'
                  : 'Collapse details'
                : isZh
                  ? '展開詳情'
                  : 'Expand details'
            }
            aria-expanded={isExpanded}
            aria-controls={detailsId}
            className="cursor-pointer p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <Icon
              name="chevron-down"
              className={`h-4 w-4 transition-transform duration-200 ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      <div
        id={detailsId}
        role="region"
        aria-label={`${hospital.hospitalName} details`}
        aria-hidden={!isExpanded}
        className={`grid overflow-hidden transition-[grid-template-rows,opacity,margin] duration-200 motion-reduce:transition-none ${
          isExpanded ? 'mt-3 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-[var(--border-hairline)] pt-3 text-sm">
            <HospitalDetails
              isDark={isDark}
              labels={labels}
              hospital={hospital}
              selectedCategory={selectedCategory}
              languageMode={languageMode}
              travelMinutes={metrics?.travelMinutes}
              onActionClick={(event) => {
                event.stopPropagation()
              }}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

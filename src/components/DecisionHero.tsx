import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { DecisionRecommendation } from '../utils/decisionEngine'
import { buildWhatsAppShareUrl, formatMinutesCompact } from '../utils/decisionEngine'
import type { LanguageMode } from '../constants/labels'
import type { LocationStatus } from '../hooks/useLocation'
import { Icon } from './Icon'

interface DecisionHeroProps {
  recommendation: DecisionRecommendation
  selectedCategory: TriageCategory
  languageMode: LanguageMode
  hasUserLocation: boolean
  locationStatus: LocationStatus
  onUseMyLocation: () => void
  onFocusHospital: (hospital: HospitalWaitingTime) => void
  loading: boolean
}

export function DecisionHero({
  recommendation,
  selectedCategory,
  languageMode,
  hasUserLocation,
  locationStatus,
  onUseMyLocation,
  onFocusHospital,
  loading,
}: DecisionHeroProps) {
  const isZh = languageMode === 'zh-HK'
  const { bestHospital, bestMetrics, nearestHospital, timeSavedVsNearestMinutes } = recommendation

  if (loading) {
    return (
      <section className="border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 animate-pulse">
        <div className="h-3 w-36 bg-[var(--bg-surface-subtle)]" />
        <div className="mt-3 h-7 w-2/3 bg-[var(--bg-surface-subtle)]" />
        <div className="mt-4 h-10 w-full bg-[var(--bg-surface-subtle)]" />
      </section>
    )
  }

  if (!bestHospital || !bestMetrics) {
    return null
  }

  const triage = bestHospital.triage[selectedCategory]
  const whatsAppUrl = buildWhatsAppShareUrl(
    bestHospital,
    selectedCategory,
    languageMode,
    bestMetrics.travelMinutes,
  )

  const headlineTag = hasUserLocation
    ? isZh
      ? '最快見醫生推薦（車程 + 輪候）'
      : 'FASTEST TIME-TO-DOCTOR'
    : isZh
      ? '目前全港輪候最短'
      : 'SHORTEST WAIT RIGHT NOW'

  return (
    <section
      aria-label={isZh ? '最佳就診建議' : 'Best hospital recommendation'}
      className="enter-fade-up border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[4px_4px_0px_var(--accent-signal)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[var(--accent-signal)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              {headlineTag}
            </span>
            {timeSavedVsNearestMinutes !== null && timeSavedVsNearestMinutes >= 15 && nearestHospital && (
              <span className="font-mono text-[11px] font-bold text-[var(--status-short)]">
                {isZh
                  ? `比最近的${nearestHospital.hospitalName}快約 ${formatMinutesCompact(timeSavedVsNearestMinutes, languageMode)}`
                  : `Saves ~${formatMinutesCompact(timeSavedVsNearestMinutes, languageMode)} vs ${nearestHospital.hospitalName}`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onFocusHospital(bestHospital)}
            className="mt-2 block text-left group focus-visible:outline-none focus-visible:underline"
          >
            <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)] group-hover:text-[var(--accent-signal)] transition-colors sm:text-2xl">
              {bestHospital.hospitalName}
            </h2>
          </button>

          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {bestHospital.details.district} · {bestHospital.details.address}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <div className="font-mono text-2xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums sm:text-3xl">
            {bestMetrics.totalMinutes !== null
              ? `~${formatMinutesCompact(bestMetrics.totalMinutes, languageMode)}`
              : triage.waitingTimeText}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
            {hasUserLocation && bestMetrics.travelMinutes !== null ? (
              <>
                {formatMinutesCompact(bestMetrics.travelMinutes, languageMode)}{' '}
                {isZh ? '車程' : 'travel'} + {triage.waitingTimeText} {isZh ? '輪候' : 'wait'}
              </>
            ) : (
              <>
                {isZh ? '輪候 ' : 'Wait '}
                {triage.waitingTimeText}
                {triage.upperBoundText ? ` (${triage.upperBoundText})` : ''}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar: Navigate, Call A&E, Share via WhatsApp, or Enable GPS */}
      <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-hairline)]">
        <a
          href={bestHospital.details.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tactile-press inline-flex min-h-10 items-center justify-center gap-1.5 bg-[var(--bg-ink-invert)] px-3.5 py-2 text-xs font-bold tracking-wide text-[var(--ink-invert-text)] transition-opacity hover:opacity-90"
        >
          <Icon name="compass" className="h-3.5 w-3.5" strokeWidth={2.2} />
          {isZh ? '立即導航' : 'Navigate'}
        </a>

        {bestHospital.details.phone.dialHref && (
          <a
            href={bestHospital.details.phone.dialHref}
            className="tactile-press inline-flex min-h-10 items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-subtle)]"
          >
            <Icon name="phone" className="h-3.5 w-3.5" strokeWidth={2.2} />
            {isZh ? '致電醫院' : 'Call A&E'}
          </a>
        )}

        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tactile-press inline-flex min-h-10 items-center justify-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
        >
          <Icon name="share" className="h-3.5 w-3.5" strokeWidth={2.2} />
          {isZh ? 'WhatsApp 通知家人' : 'Share to Family'}
        </a>

        {!hasUserLocation && (
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={locationStatus === 'locating'}
            className="tactile-press inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 bg-[var(--accent-signal)] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--accent-signal-hover)] disabled:opacity-50 sm:ml-auto sm:min-h-10 sm:w-auto"
          >
            <Icon name="map-pin" className="h-3.5 w-3.5" strokeWidth={2.5} />
            {locationStatus === 'locating'
              ? isZh
                ? '定位中...'
                : 'Locating...'
              : isZh
                ? '使用我的位置（計埋車程）'
                : 'Use my location (+ travel time)'}
          </button>
        )}
      </div>
    </section>
  )
}

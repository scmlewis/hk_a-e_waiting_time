// src/components/MapPopup.tsx
import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { HospitalDetailsLabels } from '../components/HospitalDetails'
import type { LanguageMode } from '../constants/labels'
import { buildWhatsAppShareUrl } from '../utils/decisionEngine'
import { Icon } from './Icon'

interface MapPopupProps {
  hospital: HospitalWaitingTime
  selectedTriageCategory: TriageCategory
  languageMode: LanguageMode
  labels: HospitalDetailsLabels
  onClose: () => void
}

export function MapPopup({ hospital, selectedTriageCategory, languageMode, labels, onClose }: MapPopupProps) {
  const isZh = languageMode === 'zh-HK'
  const triage = hospital.triage[selectedTriageCategory]
  const localizedName =
    languageMode === 'zh-HK'
      ? hospital.details.localized?.['zh-HK']?.hospitalName ?? hospital.hospitalName
      : hospital.hospitalName

  const whatsAppUrl = buildWhatsAppShareUrl(hospital, selectedTriageCategory, languageMode)

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={localizedName}
      className="bg-[var(--bg-surface)] p-3 text-[var(--ink-primary)] sm:p-3.5"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold leading-snug">{localizedName}</h3>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
            {hospital.details.district} ·{' '}
            <span className="font-mono font-bold text-[var(--ink-primary)]">
              {labels.category}: {selectedTriageCategory} · {triage.waitingTimeText}
              {triage.upperBoundText ? ` (${triage.upperBoundText})` : ''}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 cursor-pointer border border-[var(--border-subtle)] p-1 text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap">
        <a
          href={hospital.details.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ae-popup-btn-primary inline-flex min-h-9 items-center justify-center gap-1 bg-[var(--bg-ink-invert)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink-invert-text)] sm:px-3 sm:text-xs"
        >
          <Icon name="map-pin" className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{labels.viewOnMaps}</span>
        </a>
        {hospital.details.phone.dialHref && (
          <a
            href={hospital.details.phone.dialHref}
            className="ae-popup-btn-secondary inline-flex min-h-9 items-center justify-center gap-1 border border-[var(--border-strong)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink-primary)] sm:px-3 sm:text-xs"
          >
            <Icon name="phone" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{labels.callHospital}</span>
          </a>
        )}
        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ae-popup-btn-secondary inline-flex min-h-9 items-center justify-center gap-1 border border-[var(--border-subtle)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)] sm:px-3 sm:text-xs"
        >
          <Icon name="share" className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{isZh ? '分享' : 'Share'}</span>
        </a>
      </div>
    </div>
  )
}

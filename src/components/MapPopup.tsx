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
      className="bg-[var(--bg-surface)] p-4 text-[var(--ink-primary)]"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold leading-snug">{localizedName}</h3>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">{hospital.details.district}</p>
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

      <p className="mt-2 font-mono text-xs font-bold leading-snug text-[var(--ink-primary)]">
        {labels.category}: {selectedTriageCategory} · {triage.waitingTimeText}
        {triage.upperBoundText ? ` (${triage.upperBoundText})` : ''}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <a
          href={hospital.details.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ae-popup-btn-primary inline-flex min-h-9 items-center gap-1 bg-[var(--bg-ink-invert)] px-3 py-1.5 text-xs font-bold text-[var(--ink-invert-text)]"
        >
          <Icon name="map-pin" className="h-3.5 w-3.5" />
          {labels.viewOnMaps}
        </a>
        {hospital.details.phone.dialHref && (
          <a
            href={hospital.details.phone.dialHref}
            className="ae-popup-btn-secondary inline-flex min-h-9 items-center gap-1 border border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
          >
            <Icon name="phone" className="h-3.5 w-3.5" />
            {labels.callHospital}
          </a>
        )}
        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ae-popup-btn-secondary inline-flex min-h-9 items-center gap-1 border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
        >
          <Icon name="share" className="h-3.5 w-3.5" />
          {isZh ? '分享' : 'Share'}
        </a>
      </div>
    </div>
  )
}

import { TRIAGE_KEYS, getTriageCategoryShortLabel } from '../constants/triage'
import type { MouseEvent } from 'react'
import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { LanguageMode } from '../constants/labels'
import { deriveWaitStatusFromText } from '../utils/parseWaitTime'
import { getWaitingTimeTone, getWaitingTimeDot } from '../utils/waitTone'
import { buildWhatsAppShareUrl } from '../utils/decisionEngine'
import { Icon } from './Icon'

export interface HospitalDetailsLabels {
  allTriageCategories: string
  category: string
  address: string
  district: string
  contact: string
  callHospital: string
  viewOnMaps: string
  shortWait: string
  moderateWait: string
  longWait: string
  unknownWait: string
}

interface HospitalDetailsProps {
  isDark: boolean
  labels: HospitalDetailsLabels
  hospital: HospitalWaitingTime
  selectedCategory?: TriageCategory
  languageMode?: LanguageMode
  travelMinutes?: number | null
  layout?: 'stack' | 'columns'
  onActionClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

export function HospitalDetails({
  isDark,
  labels,
  hospital,
  selectedCategory = 'III',
  languageMode = 'en',
  travelMinutes,
  layout = 'stack',
  onActionClick,
}: HospitalDetailsProps) {
  const isZh = languageMode === 'zh-HK'
  const whatsAppUrl = buildWhatsAppShareUrl(hospital, selectedCategory, languageMode, travelMinutes)

  return (
    <div className={`flex flex-col gap-4 ${layout === 'columns' ? 'md:grid md:grid-cols-2 md:gap-6' : ''}`}>
      <section>
        <div className="mb-2 flex items-center gap-2">
          <div className="h-1.5 w-1.5 bg-[var(--accent-signal)]" />
          <h4 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--ink-secondary)]">
            {labels.allTriageCategories}
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {TRIAGE_KEYS.map((category) => {
            const label = getTriageCategoryShortLabel(category)
            const triage = hospital.triage[category]
            const mainWaitStatus = triage.waitStatus
            const upperBoundStatus = triage.upperBoundText
              ? triage.upperBoundWaitStatus ?? deriveWaitStatusFromText(triage.upperBoundText, mainWaitStatus)
              : null

            return (
              <div
                key={category}
                className="flex items-center justify-between border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  <span className={`h-2 w-2 rounded-full ${getWaitingTimeDot(mainWaitStatus)}`} />
                  {label}
                </span>
                <span className={`text-sm font-bold font-mono tabular-nums tracking-tight ${getWaitingTimeTone(mainWaitStatus, isDark)}`}>
                  {triage.waitingTimeText}
                  {triage.upperBoundText && upperBoundStatus && (
                    <span className="ml-1 opacity-80">
                      <span className="text-[var(--ink-muted)]">&ndash;</span>
                      <span className={getWaitingTimeTone(upperBoundStatus, isDark)}> {triage.upperBoundText}</span>
                    </span>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              {labels.address}
            </p>
            <p className="mt-0.5 text-xs font-medium leading-relaxed text-[var(--ink-primary)]">
              {hospital.details.address}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                {labels.district}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[var(--ink-primary)]">
                {hospital.details.district}
              </p>
            </div>

            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                {labels.contact}
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {hospital.details.phone.display}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <a
            href={hospital.details.mapsUrl}
            target="_blank"
            rel="noreferrer"
            onClick={onActionClick}
            className="tactile-press inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-[var(--bg-ink-invert)] px-3.5 py-2 text-xs font-bold tracking-wide text-[var(--ink-invert-text)] transition-opacity hover:opacity-90 sm:flex-none"
          >
            <Icon name="map-pin" className="h-3.5 w-3.5" strokeWidth={2.5} />
            {labels.viewOnMaps}
          </a>

          {hospital.details.phone.dialHref && (
            <a
              href={hospital.details.phone.dialHref}
              onClick={onActionClick}
              className="tactile-press inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold tracking-wide text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-subtle)] sm:flex-none"
            >
              <Icon name="phone" className="h-3.5 w-3.5" strokeWidth={2.5} />
              {labels.callHospital}
            </a>
          )}

          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noreferrer"
            onClick={onActionClick}
            className="tactile-press inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] sm:flex-none"
          >
            <Icon name="share" className="h-3.5 w-3.5" strokeWidth={2.2} />
            {isZh ? 'WhatsApp 分享' : 'Share'}
          </a>
        </div>
      </section>
    </div>
  )
}

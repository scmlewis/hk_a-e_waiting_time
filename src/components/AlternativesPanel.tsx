import { useState } from 'react'
import { PRIVATE_ALTERNATIVES } from '../constants/privateAlternatives'
import type { LanguageMode } from '../constants/labels'
import { Icon } from './Icon'

interface AlternativesPanelProps {
  languageMode: LanguageMode
  defaultOpen?: boolean
}

export function AlternativesPanel({ languageMode, defaultOpen = false }: AlternativesPanelProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const [regionFilter, setRegionFilter] = useState<'all' | 'hk-island' | 'kowloon' | 'nt'>('all')
  const isZh = languageMode === 'zh-HK'

  const filtered =
    regionFilter === 'all'
      ? PRIVATE_ALTERNATIVES
      : PRIVATE_ALTERNATIVES.filter((item) => item.region === regionFilter)

  return (
    <section
      aria-label={isZh ? '24 小時私家急診及夜診替代方案' : '24-Hour Private Urgent Care Alternatives'}
      className="instrument-card"
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center justify-between gap-3 p-3.5 text-left transition-colors hover:bg-[var(--bg-surface-subtle)]"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="border border-[var(--status-moderate)]/40 bg-[var(--status-moderate-bg)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--status-moderate)]">
              {isZh ? '免等太久' : 'SKIP LONG WAIT?'}
            </span>
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              {isZh ? '24 小時私家急診 / 門診替代方案' : '24h Private Urgent Care & Night Clinics'}
            </h3>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {isZh
              ? '次緊急或非緊急個案如公立急症室輪候逾 3 小時，可考慮私家醫院 24 小時門診。'
              : 'For semi-urgent or non-urgent cases when public A&E waits exceed 3 hours.'}
          </p>
        </div>
        <Icon
          name="chevron-down"
          className={`h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="border-t border-[var(--border-hairline)] p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', en: 'All HK', zh: '全港' },
                { id: 'hk-island', en: 'HK Island', zh: '港島' },
                { id: 'kowloon', en: 'Kowloon', zh: '九龍' },
                { id: 'nt', en: 'New Territories', zh: '新界' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionFilter(tab.id)}
                className={`cursor-pointer border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  regionFilter === tab.id
                    ? 'border-[var(--border-strong)] bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {isZh ? tab.zh : tab.en}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filtered.map((clinic) => (
              <div
                key={clinic.id}
                className="flex flex-col justify-between border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-bold text-[var(--ink-primary)]">
                      {isZh ? clinic.nameZh : clinic.nameEn}
                    </h4>
                    <span className="shrink-0 font-mono text-[10px] font-semibold text-[var(--status-short)]">
                      {isZh ? clinic.hoursZh : clinic.hoursEn}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                    {isZh ? clinic.districtZh : clinic.districtEn} ·{' '}
                    <span className="font-mono text-[var(--ink-primary)]">
                      {isZh ? clinic.feeRangeZh : clinic.feeRangeEn}
                    </span>
                  </p>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <a
                    href={clinic.dialHref}
                    className="inline-flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  >
                    <Icon name="phone" className="h-3 w-3" />
                    {clinic.phoneDisplay}
                  </a>
                  <a
                    href={clinic.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  >
                    <Icon name="map-pin" className="h-3 w-3" />
                    {isZh ? '地圖' : 'Maps'}
                  </a>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[var(--ink-muted)]">
            {isZh
              ? '註：私家醫院診金會按時段（如深夜／公眾假期）調整，前往前請先致電查詢最新收費及輪候情況。'
              : 'Note: Indicative consultation fees vary by night/holiday surcharges. Call ahead to confirm fees and availability.'}
          </p>
        </div>
      )}
    </section>
  )
}

import type { TriageCategory } from '../types/ae'
import type { LanguageMode } from '../constants/labels'
import { Icon } from './Icon'

interface TriageSelectorProps {
  selectedCategory: TriageCategory
  onSelectCategory: (category: TriageCategory) => void
  languageMode: LanguageMode
}

interface TriageOption {
  id: TriageCategory
  code: string
  titleEn: string
  titleZh: string
  cueEn: string
  cueZh: string
  accentDot: string
}

const TRIAGE_OPTIONS: TriageOption[] = [
  {
    id: 'I',
    code: 'I',
    titleEn: 'Critical',
    titleZh: '危殆',
    cueEn: 'Life-threatening',
    cueZh: '危及生命・立即搶救',
    accentDot: '#DC2626',
  },
  {
    id: 'II',
    code: 'II',
    titleEn: 'Emergency',
    titleZh: '危急',
    cueEn: 'Chest pain / trauma',
    cueZh: '胸痛・嚴重創傷',
    accentDot: '#EA580C',
  },
  {
    id: 'III',
    code: 'III',
    titleEn: 'Urgent',
    titleZh: '緊急',
    cueEn: 'High fever / fractures',
    cueZh: '高燒・劇痛・骨折',
    accentDot: '#D97706',
  },
  {
    id: 'IV_V',
    code: 'IV–V',
    titleEn: 'Semi / Non-urgent',
    titleZh: '次緊急 / 非緊急',
    cueEn: 'Minor cuts / sprains',
    cueZh: '輕微外傷・扭傷・感冒',
    accentDot: '#0E7A4B',
  },
]

export function TriageSelector({
  selectedCategory,
  onSelectCategory,
  languageMode,
}: TriageSelectorProps) {
  const isZh = languageMode === 'zh-HK'
  const showEmergencyBanner = selectedCategory === 'I' || selectedCategory === 'II'

  return (
    <section className="space-y-2.5" aria-label={isZh ? '按症狀緊急程度選擇分流' : 'Select urgency level'}>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="radiogroup" aria-label="Triage category">
        {TRIAGE_OPTIONS.map((option) => {
          const isSelected = selectedCategory === option.id
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectCategory(option.id)}
              className={`tactile-press group flex flex-col items-start border p-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                isSelected
                  ? 'border-[var(--border-strong)] bg-[var(--bg-ink-invert)] text-[var(--ink-invert-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: option.accentDot }}
                  />
                  {option.code}
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    isSelected ? 'text-[var(--ink-invert-text)]' : 'text-[var(--ink-primary)]'
                  }`}
                >
                  {isZh ? option.titleZh : option.titleEn}
                </span>
              </div>
              <span
                className={`mt-1 line-clamp-1 text-[11px] leading-tight ${
                  isSelected ? 'text-[var(--ink-invert-text)]/75' : 'text-[var(--ink-secondary)]'
                }`}
              >
                {isZh ? option.cueZh : option.cueEn}
              </span>
            </button>
          )
        })}
      </div>

      {showEmergencyBanner && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--accent-signal)] bg-[var(--accent-signal-soft)] px-3.5 py-2.5"
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold text-[var(--accent-signal-ink)]">
            <Icon name="alert" className="h-4 w-4 shrink-0 text-[var(--accent-signal)]" strokeWidth={2.5} />
            <span>
              {isZh
                ? '危殆或危急情況切勿自行等候或比較輪候時間，請立即召喚救護車。'
                : 'For life-threatening or critical emergencies, do not compare wait times—call an ambulance immediately.'}
            </span>
          </div>
          <a
            href="tel:999"
            className="tactile-press inline-flex shrink-0 items-center gap-1.5 bg-[var(--accent-signal)] px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-signal-hover)]"
          >
            <Icon name="phone" className="h-3.5 w-3.5" strokeWidth={2.5} />
            {isZh ? '立即致電 999' : 'CALL 999 NOW'}
          </a>
        </div>
      )}
    </section>
  )
}

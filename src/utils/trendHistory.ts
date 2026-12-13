import type { HospitalWaitingTime, TriageCategory } from '../types/ae'

const HISTORY_STORAGE_KEY = 'ewt_trend_history_v1'
const MAX_SNAPSHOTS = 24
const MIN_SNAPSHOT_GAP_MS = 10 * 60 * 1000 // 10 minutes between distinct points

export type TrendDirection = 'rising' | 'clearing' | 'steady' | 'insufficient'

export interface TrendSnapshot {
  timestamp: number
  sourceUpdateTime: string
  /** Map of canonical hospital name -> category -> wait minutes */
  waits: Record<string, Partial<Record<TriageCategory, number>>>
}

export interface HospitalTrend {
  direction: TrendDirection
  deltaMinutes: number | null
  series: number[]
}

function readSnapshots(): TrendSnapshot[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as TrendSnapshot[]) : []
  } catch {
    return []
  }
}

function writeSnapshots(snapshots: TrendSnapshot[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(snapshots.slice(-MAX_SNAPSHOTS)))
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Records a live snapshot of hospital wait times into localStorage for trend calculation.
 * Deduplicates identical source timestamps or snapshots taken <10 minutes apart.
 */
export function recordTrendSnapshot(hospitals: HospitalWaitingTime[]): TrendSnapshot[] {
  if (hospitals.length === 0) return readSnapshots()

  const existing = readSnapshots()
  const sourceUpdateTime = hospitals[0]?.updateTime ?? ''
  const now = Date.now()
  const latest = existing[existing.length - 1]

  const waits: TrendSnapshot['waits'] = {}
  for (const h of hospitals) {
    const entry: Partial<Record<TriageCategory, number>> = {}
    for (const cat of ['I', 'II', 'III', 'IV_V'] as const) {
      const mins = h.triage[cat].waitingMinutes
      if (typeof mins === 'number' && Number.isFinite(mins)) {
        entry[cat] = mins
      }
    }
    waits[h.hospitalName] = entry
  }

  const nextSnapshot: TrendSnapshot = {
    timestamp: now,
    sourceUpdateTime,
    waits,
  }

  if (
    latest &&
    ((sourceUpdateTime && latest.sourceUpdateTime === sourceUpdateTime) ||
      now - latest.timestamp < MIN_SNAPSHOT_GAP_MS)
  ) {
    const updated = [...existing.slice(0, -1), nextSnapshot]
    writeSnapshots(updated)
    return updated
  }

  const updated = [...existing, nextSnapshot].slice(-MAX_SNAPSHOTS)
  writeSnapshots(updated)
  return updated
}

/**
 * Computes trend direction, delta, and sparkline series for a given hospital & category.
 */
export function getHospitalTrend(
  snapshots: TrendSnapshot[],
  canonicalHospitalName: string,
  category: TriageCategory,
  currentMinutes: number | null,
): HospitalTrend {
  const series: number[] = []
  for (const snap of snapshots) {
    const val = snap.waits[canonicalHospitalName]?.[category]
    if (typeof val === 'number' && Number.isFinite(val)) {
      series.push(val)
    }
  }

  if (series.length === 0 && typeof currentMinutes === 'number') {
    series.push(currentMinutes)
  }

  if (series.length < 2) {
    return {
      direction: 'insufficient',
      deltaMinutes: null,
      series,
    }
  }

  const first = series[0]
  const last = series[series.length - 1]
  const delta = last - first

  let direction: TrendDirection = 'steady'
  if (delta >= 15) direction = 'rising'
  else if (delta <= -15) direction = 'clearing'

  return {
    direction,
    deltaMinutes: delta,
    series,
  }
}

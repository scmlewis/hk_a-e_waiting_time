import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { LanguageMode } from '../constants/labels'

export type StressLevel = 'calm' | 'moderate' | 'elevated' | 'surge'

export interface RegionLoad {
  id: 'hk-island' | 'kowloon' | 'nt'
  labelEn: string
  labelZh: string
  avgMinutes: number | null
  loadPercent: number
  hospitalCount: number
}

export interface CitywidePulseStats {
  loadPercent: number
  stressLevel: StressLevel
  medianWaitMinutes: number | null
  shortestWaitMinutes: number | null
  longestWaitMinutes: number | null
  regions: RegionLoad[]
}

export interface HospitalDecisionMetrics {
  travelMinutes: number | null
  totalMinutes: number | null
  deltaVsMedianMinutes: number | null
  isFerryRequired: boolean
}

export interface DecisionRecommendation {
  bestHospital: HospitalWaitingTime | null
  bestMetrics: HospitalDecisionMetrics | null
  nearestHospital: HospitalWaitingTime | null
  timeSavedVsNearestMinutes: number | null
  metricsByHospital: Map<string, HospitalDecisionMetrics>
  citywide: CitywidePulseStats
}

const ISLAND_HOSPITALS = new Set(['St John Hospital', '長洲醫院'])

/**
 * Estimates urban taxi/car travel time in Hong Kong from straight-line distance.
 * Uses a 1.35x road-winding factor, 28 km/h urban average speed, and 5-minute dispatch buffer.
 */
export function estimateTravelMinutes(distanceKm: number | null | undefined, hospitalName: string): {
  minutes: number | null
  isFerryRequired: boolean
} {
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm < 0) {
    return { minutes: null, isFerryRequired: ISLAND_HOSPITALS.has(hospitalName) }
  }

  const isFerryRequired = ISLAND_HOSPITALS.has(hospitalName)
  const roadKm = distanceKm * 1.35
  const driveMinutes = (roadKm / 28) * 60 + 5
  const total = isFerryRequired ? Math.round(driveMinutes + 40) : Math.max(4, Math.round(driveMinutes))

  return { minutes: total, isFerryRequired }
}

function getRegionId(cluster: string): 'hk-island' | 'kowloon' | 'nt' {
  if (cluster.startsWith('Hong Kong')) return 'hk-island'
  if (cluster.startsWith('Kowloon')) return 'kowloon'
  return 'nt'
}

/**
 * Normalizes a waiting time in minutes into a 0-100 stress percentage
 * calibrated to the selected triage category's expectations.
 */
function minutesToLoadPercent(minutes: number, category: TriageCategory): number {
  const ceiling = category === 'I' ? 30 : category === 'II' ? 60 : category === 'III' ? 180 : 360
  return Math.max(8, Math.min(100, Math.round((minutes / ceiling) * 100)))
}

function deriveStressLevel(loadPercent: number): StressLevel {
  if (loadPercent >= 78) return 'surge'
  if (loadPercent >= 56) return 'elevated'
  if (loadPercent >= 32) return 'moderate'
  return 'calm'
}

export function formatMinutesCompact(minutes: number, locale: LanguageMode): string {
  if (minutes < 60) {
    return locale === 'zh-HK' ? `${minutes} 分鐘` : `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (remainder === 0) {
    return locale === 'zh-HK' ? `${hours} 小時` : `${hours}h`
  }
  return locale === 'zh-HK' ? `${hours} 小時 ${remainder} 分` : `${hours}h ${remainder}m`
}

export function computeHospitalDecisions(
  hospitals: HospitalWaitingTime[],
  category: TriageCategory,
): DecisionRecommendation {
  const validWaits = hospitals
    .map((h) => h.triage[category].waitingMinutes)
    .filter((m): m is number => typeof m === 'number' && Number.isFinite(m))
    .sort((a, b) => a - b)

  const medianWaitMinutes =
    validWaits.length > 0
      ? validWaits.length % 2 === 1
        ? validWaits[Math.floor(validWaits.length / 2)]
        : Math.round((validWaits[validWaits.length / 2 - 1] + validWaits[validWaits.length / 2]) / 2)
      : null

  const shortestWaitMinutes = validWaits.length > 0 ? validWaits[0] : null
  const longestWaitMinutes = validWaits.length > 0 ? validWaits[validWaits.length - 1] : null

  const avgWaitMinutes =
    validWaits.length > 0 ? validWaits.reduce((sum, val) => sum + val, 0) / validWaits.length : null

  const loadPercent = avgWaitMinutes !== null ? minutesToLoadPercent(avgWaitMinutes, category) : 0
  const stressLevel = deriveStressLevel(loadPercent)

  const regionBuckets: Record<'hk-island' | 'kowloon' | 'nt', number[]> = {
    'hk-island': [],
    kowloon: [],
    nt: [],
  }

  const metricsByHospital = new Map<string, HospitalDecisionMetrics>()

  for (const hospital of hospitals) {
    const waitMinutes = hospital.triage[category].waitingMinutes
    const { minutes: travelMinutes, isFerryRequired } = estimateTravelMinutes(
      hospital.distanceKm,
      hospital.hospitalName,
    )

    const totalMinutes =
      waitMinutes !== null ? (travelMinutes !== null ? waitMinutes + travelMinutes : waitMinutes) : null

    const deltaVsMedianMinutes =
      waitMinutes !== null && medianWaitMinutes !== null ? waitMinutes - medianWaitMinutes : null

    metricsByHospital.set(hospital.hospitalName, {
      travelMinutes,
      totalMinutes,
      deltaVsMedianMinutes,
      isFerryRequired,
    })

    if (waitMinutes !== null) {
      regionBuckets[getRegionId(hospital.details.cluster)].push(waitMinutes)
    }
  }

  const buildRegionLoad = (
    id: 'hk-island' | 'kowloon' | 'nt',
    labelEn: string,
    labelZh: string,
  ): RegionLoad => {
    const values = regionBuckets[id]
    const avg = values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null
    return {
      id,
      labelEn,
      labelZh,
      avgMinutes: avg,
      loadPercent: avg !== null ? minutesToLoadPercent(avg, category) : 0,
      hospitalCount: values.length,
    }
  }

  const regions: RegionLoad[] = [
    buildRegionLoad('hk-island', 'HK Island', '港島'),
    buildRegionLoad('kowloon', 'Kowloon', '九龍'),
    buildRegionLoad('nt', 'New Territories', '新界'),
  ]

  // Exclude ferry-only Cheung Chau from default auto-recommendation unless it is the only hospital or user is on Cheung Chau (<4km)
  const eligibleForRecommendation = hospitals.filter((h) => {
    const metrics = metricsByHospital.get(h.hospitalName)
    if (!metrics || metrics.totalMinutes === null) return false
    if (metrics.isFerryRequired && (typeof h.distanceKm !== 'number' || h.distanceKm > 4)) {
      return false
    }
    return true
  })

  const ranked = [...eligibleForRecommendation].sort((a, b) => {
    const aTotal = metricsByHospital.get(a.hospitalName)?.totalMinutes ?? Infinity
    const bTotal = metricsByHospital.get(b.hospitalName)?.totalMinutes ?? Infinity
    if (aTotal !== bTotal) return aTotal - bTotal
    const aDist = a.distanceKm ?? Infinity
    const bDist = b.distanceKm ?? Infinity
    return aDist - bDist
  })

  const bestHospital = ranked[0] ?? null
  const bestMetrics = bestHospital ? metricsByHospital.get(bestHospital.hospitalName) ?? null : null

  // Find nearest hospital if GPS is active
  const withLocation = eligibleForRecommendation.filter((h) => typeof h.distanceKm === 'number')
  const nearestHospital =
    withLocation.length > 0
      ? [...withLocation].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))[0]
      : null

  let timeSavedVsNearestMinutes: number | null = null
  if (bestHospital && nearestHospital && bestHospital.hospitalName !== nearestHospital.hospitalName) {
    const bestTotal = metricsByHospital.get(bestHospital.hospitalName)?.totalMinutes ?? null
    const nearestTotal = metricsByHospital.get(nearestHospital.hospitalName)?.totalMinutes ?? null
    if (bestTotal !== null && nearestTotal !== null && nearestTotal > bestTotal) {
      timeSavedVsNearestMinutes = nearestTotal - bestTotal
    }
  }

  return {
    bestHospital,
    bestMetrics,
    nearestHospital,
    timeSavedVsNearestMinutes,
    metricsByHospital,
    citywide: {
      loadPercent,
      stressLevel,
      medianWaitMinutes,
      shortestWaitMinutes,
      longestWaitMinutes,
      regions,
    },
  }
}

export function buildWhatsAppShareUrl(
  hospital: HospitalWaitingTime,
  category: TriageCategory,
  locale: LanguageMode,
  travelMinutes?: number | null,
): string {
  const waitText = hospital.triage[category].waitingTimeText
  const travelPart =
    typeof travelMinutes === 'number'
      ? locale === 'zh-HK'
        ? `，預計車程約 ${formatMinutesCompact(travelMinutes, locale)}`
        : `, est. travel ~${formatMinutesCompact(travelMinutes, locale)}`
      : ''

  const text =
    locale === 'zh-HK'
      ? `我正前往【${hospital.hospitalName}】急症室（目前輪候約 ${waitText}${travelPart}）。地址：${hospital.details.address}`
      : `Heading to ${hospital.hospitalName} A&E (current wait: ${waitText}${travelPart}). Address: ${hospital.details.address}`

  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

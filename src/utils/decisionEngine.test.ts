import { describe, it, expect } from 'vitest'
import {
  buildWhatsAppShareUrl,
  computeHospitalDecisions,
  estimateTravelMinutes,
} from './decisionEngine'
import type { HospitalWaitingTime } from '../types/ae'

const makeHospital = (
  name: string,
  cluster: string,
  waitMinutes: number,
  distanceKm?: number,
): HospitalWaitingTime => ({
  hospitalName: name,
  updateTime: '2026-12-13 16:00',
  distanceKm: distanceKm ?? null,
  triage: {
    I: { waitingTimeText: '0 min', waitingMinutes: 0, waitStatus: 'short', metricUsed: 't1wt' },
    II: { waitingTimeText: '15 min', waitingMinutes: 15, waitStatus: 'short', metricUsed: 't2wt' },
    III: {
      waitingTimeText: `${waitMinutes} min`,
      waitingMinutes: waitMinutes,
      waitStatus: waitMinutes <= 60 ? 'short' : waitMinutes <= 180 ? 'moderate' : 'long',
      metricUsed: 't3p50',
    },
    IV_V: {
      waitingTimeText: `${waitMinutes * 2} min`,
      waitingMinutes: waitMinutes * 2,
      waitStatus: 'long',
      metricUsed: 't45p50',
    },
  },
  details: {
    cluster,
    district: 'Central',
    address: '100 Main St',
    location: { lat: 22.28, lng: 114.15 },
    phone: { display: '2595 6111', dialHref: 'tel:+85225956111' },
    mapsUrl: 'https://maps.google.com',
  },
})

describe('decisionEngine', () => {
  it('recommends the hospital with fastest total travel + wait time and calculates time saved', () => {
    const qmh = makeHospital('Queen Mary Hospital', 'Hong Kong West', 180, 2.0) // ~11m travel + 180m wait = 191m
    const ruttonjee = makeHospital('Ruttonjee Hospital', 'Hong Kong East', 45, 5.0) // ~19m travel + 45m wait = 64m

    const result = computeHospitalDecisions([qmh, ruttonjee], 'III')

    expect(result.bestHospital?.hospitalName).toBe('Ruttonjee Hospital')
    expect(result.nearestHospital?.hospitalName).toBe('Queen Mary Hospital')
    expect(result.timeSavedVsNearestMinutes).toBeGreaterThan(100)
    expect(result.citywide.regions).toHaveLength(3)
    expect(result.citywide.loadPercent).toBeGreaterThan(0)
  })

  it('adds ferry buffer for St John Hospital on Cheung Chau', () => {
    const urban = estimateTravelMinutes(5, 'Ruttonjee Hospital')
    const island = estimateTravelMinutes(5, 'St John Hospital')

    expect(urban.isFerryRequired).toBe(false)
    expect(island.isFerryRequired).toBe(true)
    expect((island.minutes ?? 0) - (urban.minutes ?? 0)).toBeGreaterThanOrEqual(35)
  })

  it('generates bilingual WhatsApp share URLs', () => {
    const hosp = makeHospital('Ruttonjee Hospital', 'Hong Kong East', 45, 3)
    const enUrl = buildWhatsAppShareUrl(hosp, 'III', 'en', 15)
    const zhUrl = buildWhatsAppShareUrl(hosp, 'III', 'zh-HK', 15)

    expect(enUrl).toContain('https://wa.me/?text=')
    expect(decodeURIComponent(enUrl)).toContain('Ruttonjee Hospital')
    expect(decodeURIComponent(zhUrl)).toContain('急症室')
  })
})

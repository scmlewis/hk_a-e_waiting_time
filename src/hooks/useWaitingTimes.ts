import { useCallback, useEffect, useRef, useState } from 'react'
import type { HospitalWaitingTime } from '../types/ae'
import { fetchWaitingTimes } from '../services/aeService'
import { isSourceDataStale } from '../utils/time'
import { REFRESH_INTERVAL_SECONDS } from '../constants/thresholds'
import { trackError, trackEvent } from '../services/telemetry'
import { recordTrendSnapshot, type TrendSnapshot } from '../utils/trendHistory'

const LAST_PAYLOAD_STORAGE_KEY = 'ewt_last_payload_v1'

function readCachedHospitals(): HospitalWaitingTime[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(LAST_PAYLOAD_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as HospitalWaitingTime[]) : []
  } catch {
    return []
  }
}

function writeCachedHospitals(data: HospitalWaitingTime[]): void {
  if (typeof window === 'undefined' || data.length === 0) return
  try {
    window.localStorage.setItem(LAST_PAYLOAD_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage quota errors
  }
}

export function useWaitingTimes() {
  const [hospitals, setHospitals] = useState<HospitalWaitingTime[]>([])
  const [trendSnapshots, setTrendSnapshots] = useState<TrendSnapshot[]>([])
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshPulse, setRefreshPulse] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [isStale, setIsStale] = useState(false)
  const [isSourceStale, setIsSourceStale] = useState(false)
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL_SECONDS)
  const hasDataRef = useRef(false)
  const pulseTimerRef = useRef<number | null>(null)

  const loadData = useCallback(async () => {
    const hasCachedData = hasDataRef.current

    if (hasCachedData) {
      setIsRefreshing(true)
    } else {
      setLoading(true)
    }

    try {
      const data = await fetchWaitingTimes()
      setHospitals(data)
      writeCachedHospitals(data)

      if (data.length > 0) {
        setTrendSnapshots(recordTrendSnapshot(data))
      }

      if (hasCachedData && data.length > 0) {
        setRefreshPulse(true)
        if (pulseTimerRef.current !== null) {
          window.clearTimeout(pulseTimerRef.current)
        }
        pulseTimerRef.current = window.setTimeout(() => {
          setRefreshPulse(false)
          pulseTimerRef.current = null
        }, 1200)
      }

      hasDataRef.current = data.length > 0
      setError(null)
      setRefreshError(null)
      setIsStale(false)

      const sourceUpdateTime = data[0]?.updateTime ?? ''
      setIsSourceStale(isSourceDataStale(sourceUpdateTime))

      void trackEvent('wait_data_loaded', {
        hospitalCount: data.length,
        hasUnknownWait: data.some((hospital) =>
          Object.values(hospital.triage).some((triage) => triage.waitStatus === 'unknown'),
        ),
        sourceStale: isSourceDataStale(sourceUpdateTime),
        refreshType: hasCachedData ? 'background' : 'initial',
      })
    } catch (fetchError) {
      const message = fetchError instanceof Error ? fetchError.message : 'Unable to load data'

      void trackError(fetchError, {
        area: 'wait_data_load',
        refreshType: hasCachedData ? 'background' : 'initial',
        hasCachedData,
      })

      if (!hasCachedData) {
        const offlineFallback = readCachedHospitals()
        if (offlineFallback.length > 0) {
          setHospitals(offlineFallback)
          hasDataRef.current = true
          setIsStale(true)
          setRefreshError(message)
          setError(null)
        } else {
          setIsStale(false)
          setError(message)
        }
      } else {
        setIsStale(true)
        setRefreshError(message)
      }
    } finally {
      setLoading(false)
      setIsRefreshing(false)
      setCountdown(REFRESH_INTERVAL_SECONDS)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((current) => {
        if (current <= 1) {
          void loadData()
          return REFRESH_INTERVAL_SECONDS
        }
        return current - 1
      })
    }, 1000)

    return () => {
      window.clearInterval(timer)
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current)
      }
    }
  }, [loadData])

  const sourceUpdateTime = hospitals[0]?.updateTime ?? ''

  return {
    hospitals,
    trendSnapshots,
    loading,
    isRefreshing,
    refreshPulse,
    error,
    refreshError,
    isStale,
    isSourceStale,
    countdown,
    sourceUpdateTime,
    loadData,
  }
}

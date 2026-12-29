// src/components/HospitalMap.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { HospitalWaitingTime, TriageCategory } from '../types/ae'
import type { AppLabels, LanguageMode } from '../constants/labels'
import type { Coordinate } from '../utils/distance'
import type { LocationStatus } from '../hooks/useLocation'
import { WAIT_STATUS_COLORS } from '../constants/mapColors'
import { HK_MAP_BOUNDS } from '../utils/geoProjection'
import { MapPopup } from './MapPopup'
import { trackEvent } from '../services/telemetry'

interface HospitalMapProps {
  hospitals: HospitalWaitingTime[]
  selectedTriageCategory: TriageCategory
  userLocation: Coordinate | null
  locationStatus: LocationStatus
  loading: boolean
  error: string | null
  labels: AppLabels
  languageMode: LanguageMode
  isDark?: boolean
  highlightedHospitalName?: string | null
  bestHospitalName?: string | null
  onSelectHospital?: (hospitalName: string) => void
  fillHeight?: boolean
  edgeToEdgeMobile?: boolean
  onOpenMobileFilter?: () => void
  activeFilterLabel?: string
  onRefresh?: () => void
  isRefreshing?: boolean
}

const HK_CENTER: L.LatLngTuple = [22.34, 114.15]
const HK_ZOOM = 11

// Free, zero-API-key OpenStreetMap tiles with CARTO fallback if rate-limited or unreachable
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const FALLBACK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

function compactWaitLabel(text: string, locale: LanguageMode): string {
  const cleaned = text
    .replace(/Around\s*/gi, '~')
    .replace(/Over\s*/gi, '>')
    .replace(/Less than\s*/gi, '<')
    .replace(/\s*hours?/gi, 'h')
    .replace(/\s*minutes?/gi, 'm')
    .replace(/\s*mins?/gi, 'm')
    .replace(/約\s*/g, '~')
    .replace(/超過\s*/g, '>')
    .replace(/少於\s*/g, '<')
    .replace(/\s*小時/g, 'h')
    .replace(/\s*分鐘/g, 'm')
    .trim()

  // Prevent long operational notices (e.g. "Managing multiple resuscitation cases") from breaking map pills
  if (cleaned.length > 9) {
    return locale === 'zh-HK' ? '繁忙' : 'Busy'
  }
  return cleaned
}

export function HospitalMap({
  hospitals,
  selectedTriageCategory,
  userLocation,
  locationStatus,
  loading,
  error,
  labels,
  languageMode,
  isDark = false,
  highlightedHospitalName = null,
  bestHospitalName = null,
  onSelectHospital,
  fillHeight = false,
  edgeToEdgeMobile = false,
  onOpenMobileFilter,
  activeFilterLabel,
  onRefresh,
  isRefreshing = false,
}: HospitalMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const userMarkerRef = useRef<L.CircleMarker | null>(null)
  const userCircleRef = useRef<L.CircleMarker | null>(null)
  const popupRef = useRef<L.Popup | null>(null)
  const [popupContainer] = useState<HTMLDivElement | null>(() =>
    typeof document !== 'undefined' ? document.createElement('div') : null,
  )
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 767px)').matches
      : false,
  )
  const hasFitInitialBoundsRef = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = (event: MediaQueryListEvent) => setIsMobileViewport(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const marked = hospitals.filter((h) => h.details.location)
  const selected = marked.find((h) => h.hospitalName === selectedName) ?? null

  const selectHospital = useCallback(
    (hospital: HospitalWaitingTime) => {
      setSelectedName(hospital.hospitalName)
      onSelectHospital?.(hospital.hospitalName)
      void trackEvent('map_marker_tapped', { hospitalName: hospital.hospitalName })
    },
    [onSelectHospital],
  )

  const closePopup = () => setSelectedName(null)

  // Escape key closes popup
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedName(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  // Initialise map whenever the container is mounted (fixes blank map after loading finishes!)
  useEffect(() => {
    if (loading || (error && hospitals.length === 0)) return
    if (!mapRef.current || mapInstanceRef.current) return

    const map = L.map(mapRef.current, {
      center: HK_CENTER,
      zoom: HK_ZOOM,
      zoomControl: false,
      attributionControl: true,
      maxBounds: [
        [HK_MAP_BOUNDS.latMin, HK_MAP_BOUNDS.lngMin],
        [HK_MAP_BOUNDS.latMax, HK_MAP_BOUNDS.lngMax],
      ],
      maxBoundsViscosity: 0.8,
      minZoom: 10,
      maxZoom: 18,
    })

    const primaryTiles = L.tileLayer(OSM_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 18,
    }).addTo(map)

    let tileErrorCount = 0
    let fallbackApplied = false
    primaryTiles.on('tileerror', () => {
      tileErrorCount += 1
      if (!fallbackApplied && tileErrorCount >= 4) {
        fallbackApplied = true
        primaryTiles.remove()
        L.tileLayer(FALLBACK_TILE_URL, {
          attribution: `${TILE_ATTRIBUTION} &copy; CARTO`,
          maxZoom: 18,
          subdomains: 'abcd',
        }).addTo(map)
      }
    })

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    mapInstanceRef.current = map
    const markers = markersRef.current

    // Ensure Leaflet recalculates dimensions whenever container resizes or becomes visible
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false })
      })
      resizeObserver.observe(mapRef.current)
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false })
    }, 100)

    return () => {
      window.clearTimeout(timer)
      resizeObserver?.disconnect()
      map.remove()
      mapInstanceRef.current = null
      markers.clear()
      userMarkerRef.current = null
      userCircleRef.current = null
      hasFitInitialBoundsRef.current = false
    }
  }, [loading, error, hospitals.length])

  // Pan smoothly to highlighted hospital when user interacts with the decision rail
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !highlightedHospitalName) return

    const target = marked.find((h) => h.hospitalName === highlightedHospitalName)
    if (target?.details.location) {
      map.panTo([target.details.location.lat, target.details.location.lng], { animate: true, duration: 0.35 })
    }
  }, [highlightedHospitalName, marked, loading])

  // Sync live wait-time pill markers
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    const nextNames = new Set(marked.map((h) => h.hospitalName))

    markersRef.current.forEach((marker, name) => {
      if (!nextNames.has(name)) {
        marker.remove()
        markersRef.current.delete(name)
      }
    })

    for (const hospital of marked) {
      const { lat, lng } = hospital.details.location!
      const waitStatus = hospital.triage[selectedTriageCategory].waitStatus
      const color = WAIT_STATUS_COLORS[waitStatus]
      const waitShort = compactWaitLabel(hospital.triage[selectedTriageCategory].waitingTimeText, languageMode)
      const isSelected = hospital.hospitalName === selectedName || hospital.hospitalName === highlightedHospitalName
      const isBest = hospital.hospitalName === bestHospitalName

      const icon = L.divIcon({
        className: 'ae-map-marker-wrapper',
        html: `<div class="ae-map-pill ${isSelected ? 'ae-map-pill--selected' : ''} ${
          isBest ? 'ae-map-pill--best' : ''
        }"><span class="ae-map-pill__dot" style="background:${isBest ? '#ffffff' : color}"></span><span>${waitShort}</span></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })

      let marker = markersRef.current.get(hospital.hospitalName)
      if (!marker) {
        marker = L.marker([lat, lng], {
          icon,
          zIndexOffset: isSelected ? 800 : isBest ? 500 : 100,
        })
          .addTo(map)
          .on('click', () => selectHospital(hospital))

        marker.bindTooltip(
          `${hospital.hospitalName} · ${hospital.triage[selectedTriageCategory].waitingTimeText}`,
          { direction: 'top', offset: [0, -14], className: 'map-tooltip' },
        )

        markersRef.current.set(hospital.hospitalName, marker)
      } else {
        marker.setIcon(icon)
        marker.setZIndexOffset(isSelected ? 800 : isBest ? 500 : 100)
        marker.setTooltipContent(
          `${hospital.hospitalName} · ${hospital.triage[selectedTriageCategory].waitingTimeText}`,
        )
      }
    }

    // Fit all 18 HK hospitals cleanly inside both desktop split-screen and mobile viewports once
    if (!hasFitInitialBoundsRef.current && marked.length >= 2) {
      const bounds = L.latLngBounds(
        marked.map((h) => [h.details.location!.lat, h.details.location!.lng] as L.LatLngTuple),
      )
      if (bounds.isValid()) {
        const pad = isMobileViewport ? 24 : 34
        map.fitBounds(bounds, { padding: [pad, pad], maxZoom: 11, animate: false })
        hasFitInitialBoundsRef.current = true
      }
    }
  }, [marked, selectedTriageCategory, selectedName, highlightedHospitalName, bestHospitalName, loading, languageMode, isMobileViewport, selectHospital])

  // Sync user-location marker
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (userLocation && locationStatus === 'ready') {
      if (!userCircleRef.current) {
        userCircleRef.current = L.circleMarker([userLocation.lat, userLocation.lng], {
          radius: 22,
          fillColor: '#2563EB',
          fillOpacity: 0.16,
          color: 'transparent',
          weight: 0,
          interactive: false,
        }).addTo(map)
      } else {
        userCircleRef.current.setLatLng([userLocation.lat, userLocation.lng])
      }

      if (!userMarkerRef.current) {
        userMarkerRef.current = L.circleMarker([userLocation.lat, userLocation.lng], {
          radius: 6,
          fillColor: '#2563EB',
          fillOpacity: 1,
          color: '#ffffff',
          weight: 2.5,
          interactive: false,
        }).addTo(map)
      } else {
        userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng])
      }
    } else {
      if (userCircleRef.current) {
        userCircleRef.current.remove()
        userCircleRef.current = null
      }
      if (userMarkerRef.current) {
        userMarkerRef.current.remove()
        userMarkerRef.current = null
      }
    }
  }, [userLocation, locationStatus, loading])

  // Sync desktop Leaflet popup (on mobile, we use a spacious docked bottom card instead of an in-map popup)
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    map.closePopup()
    popupRef.current = null

    if (isMobileViewport || !popupContainer) {
      return
    }

    if (selected && selected.details.location) {
      const popup = L.popup({
        maxWidth: 360,
        minWidth: 280,
        autoPan: true,
        autoPanPadding: L.point(40, 40),
        closeButton: false,
        className: 'custom-map-popup',
      })
        .setLatLng([selected.details.location.lat, selected.details.location.lng])
        .setContent(popupContainer)
        .openOn(map)

      popup.on('close', () => {
        setSelectedName(null)
      })

      popupRef.current = popup
    }
  }, [selected, loading, isMobileViewport, popupContainer])

  if (loading) {
    return (
      <div
        className={`${
          fillHeight ? 'h-full min-h-[480px]' : 'aspect-[4/3]'
        } w-full animate-pulse border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]`}
        aria-hidden="true"
      />
    )
  }

  if (error && hospitals.length === 0) {
    return (
      <p className="border border-[var(--status-long)] p-4 text-sm text-[var(--status-long)]" role="alert">
        {error}
      </p>
    )
  }

  return (
    <div
      className={`relative ${
        fillHeight ? 'h-full min-h-[420px]' : 'aspect-[4/3] min-h-[400px]'
      } w-full overflow-hidden ${
        edgeToEdgeMobile ? 'border-y md:border' : 'border'
      } border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] ${
        isDark ? 'ae-map-dark' : 'ae-map-light'
      }`}
    >
      <div ref={mapRef} className="h-full w-full" role="img" aria-label={labels.viewMap} />

      {/* Floating Legend Pill on Map (compact on mobile so it never crowds markers) */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-[400] hidden flex-wrap items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-2.5 py-1.5 font-mono text-[10px] text-[var(--ink-primary)] backdrop-blur-sm sm:flex">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[var(--accent-signal)]" />
          {languageMode === 'zh-HK' ? '最快推薦' : 'BEST'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
          {labels.shortWait}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
          {labels.moderateWait}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
          {labels.longWait}
        </span>
      </div>

      {/* Mobile floating Filter & Refresh controls tucked cleanly in top-right */}
      {(onOpenMobileFilter || onRefresh) && (
        <div className="absolute right-2.5 top-2.5 z-[450] flex items-center gap-1.5 md:hidden">
          {onOpenMobileFilter && (
            <button
              type="button"
              onClick={onOpenMobileFilter}
              className="tactile-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)] shadow-sm backdrop-blur-sm"
            >
              <span>{activeFilterLabel || labels.quickFilter}</span>
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={labels.refreshNow}
              className="tactile-press inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--ink-primary)] shadow-sm backdrop-blur-sm disabled:opacity-50"
            >
              <span className={`inline-block text-sm leading-none ${isRefreshing ? 'animate-spin' : ''}`}>↻</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile docked hospital card when a marker is tapped */}
      {isMobileViewport && selected && (
        <div className="absolute inset-x-2.5 bottom-3 z-[1100] border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl md:hidden">
          <MapPopup
            hospital={selected}
            selectedTriageCategory={selectedTriageCategory}
            languageMode={languageMode}
            labels={labels.hospitalCard}
            onClose={closePopup}
          />
        </div>
      )}

      {!isMobileViewport &&
        popupContainer &&
        selected &&
        createPortal(
          <MapPopup
            hospital={selected}
            selectedTriageCategory={selectedTriageCategory}
            languageMode={languageMode}
            labels={labels.hospitalCard}
            onClose={closePopup}
          />,
          popupContainer,
        )}
    </div>
  )
}

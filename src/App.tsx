import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppHeader, type AppView } from './components/AppHeader'
import { AeOverview } from './components/AeOverview'
import { HospitalCard } from './components/HospitalCard'
import { CitywidePulse } from './components/CitywidePulse'
import { TriageSelector } from './components/TriageSelector'
import { DecisionHero } from './components/DecisionHero'
import { AlternativesPanel } from './components/AlternativesPanel'
import { DesktopFilterBar } from './components/DesktopFilterBar'
import { MobileBottomControls } from './components/MobileBottomControls'
import { CLUSTER_ORDER, CLUSTER_NAME_ZH_HK } from './constants/hospitalMeta'
import { getLabels } from './constants/labels'
import { TRIAGE_KEYS } from './constants/triage'
import { trackEvent } from './services/telemetry'
import type { HospitalWaitingTime, TriageCategory } from './types/ae'
import { haversineDistanceKm } from './utils/distance'
import { localizeWaitTimeText } from './utils/localizeWaitTime'
import { sortHospitals, type SortMode } from './utils/sort'
import { computeHospitalDecisions } from './utils/decisionEngine'
import { getHospitalTrend } from './utils/trendHistory'
import { Icon } from './components/Icon'
import { Snackbar, type SnackbarType } from './components/Snackbar'

import { useSettings } from './hooks/useSettings'
import { useLocation } from './hooks/useLocation'
import { useWaitingTimes } from './hooks/useWaitingTimes'

const HospitalMap = lazy(() =>
  import('./components/HospitalMap').then((mod) => ({ default: mod.HospitalMap })),
)

function App() {
  const {
    languageMode,
    isDark,
    pinnedHospitals,
    toggleLanguageMode,
    toggleThemeMode,
    togglePinnedHospital,
  } = useSettings()
  const { userLocation, locationStatus, handleUseMyLocation, handleClearLocation } = useLocation()
  const {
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
  } = useWaitingTimes()

  const [searchValue, setSearchValue] = useState('')
  const [selectedCluster, setSelectedCluster] = useState('')
  const [selectedTriageCategory, setSelectedTriageCategory] = useState<TriageCategory>('III')
  const [sortMode, setSortMode] = useState<SortMode>('fastest')
  const [activeView, setActiveView] = useState<AppView>('wait-times')
  const [expandedHospitalName, setExpandedHospitalName] = useState<string | null>(null)
  const [highlightedHospitalName, setHighlightedHospitalName] = useState<string | null>(null)
  const [isMobileFilterSheetOpen, setIsMobileFilterSheetOpen] = useState(false)
  const [isMobileSortSheetOpen, setIsMobileSortSheetOpen] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [dismissedNoticeKey, setDismissedNoticeKey] = useState<string | null>(null)

  const hasTrackedPageViewRef = useRef(false)
  const hadSearchValueRef = useRef(false)

  const isZh = languageMode === 'zh-HK'
  const labels = useMemo(() => getLabels(languageMode), [languageMode])

  useEffect(() => {
    if (hasTrackedPageViewRef.current) return
    hasTrackedPageViewRef.current = true
    void trackEvent('app_page_view')
  }, [])

  const handleSortModeChange = useCallback((mode: SortMode) => {
    setSortMode((previousMode) => {
      if (previousMode !== mode) {
        void trackEvent('sort_mode_changed', { mode })
      }
      return mode
    })
  }, [])

  const handleViewChange = useCallback((nextView: AppView) => {
    setActiveView(nextView)
    void trackEvent('view_changed', { view: nextView })
    if (nextView === 'map') {
      void trackEvent('map_view_opened')
    }
  }, [])

  const handleClusterChange = useCallback((value: string) => {
    setSelectedCluster((previousValue) => {
      if (previousValue !== value) {
        void trackEvent('cluster_filter_changed', {
          from: previousValue || 'all',
          to: value || 'all',
        })
      }
      return value
    })
  }, [])

  const handleTriageCategoryChange = useCallback((value: TriageCategory) => {
    setSelectedTriageCategory((previousValue) => {
      if (previousValue !== value) {
        void trackEvent('triage_category_changed', {
          from: previousValue,
          to: value,
        })
      }
      return value
    })
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    const trimmed = value.trim()
    const hasSearchNow = trimmed.length > 0
    if (!hadSearchValueRef.current && hasSearchNow) {
      void trackEvent('search_started', { queryLength: trimmed.length })
    }
    if (hadSearchValueRef.current && !hasSearchNow) {
      void trackEvent('search_cleared')
    }
    hadSearchValueRef.current = hasSearchNow
    setSearchValue(value)
  }, [])

  // Keep canonical English hospitalName mapping so pinning & trend history stay stable across EN / 繁 switches
  const canonicalNameByDisplay = useMemo(() => {
    const map = new Map<string, string>()
    for (const h of hospitals) {
      const zhName = h.details.localized?.['zh-HK']?.hospitalName
      map.set(h.hospitalName, h.hospitalName)
      if (zhName) {
        map.set(zhName, h.hospitalName)
      }
    }
    return map
  }, [hospitals])

  const displayHospitals = useMemo(() => {
    const withDistance = hospitals.map((hospital) => {
      const distanceKm =
        userLocation && hospital.details.location
          ? haversineDistanceKm(userLocation, hospital.details.location)
          : null

      if (languageMode !== 'zh-HK') {
        return { ...hospital, distanceKm }
      }

      const localized = hospital.details.localized?.['zh-HK']
      return {
        ...hospital,
        distanceKm,
        hospitalName: localized?.hospitalName ?? hospital.hospitalName,
        details: {
          ...hospital.details,
          district: localized?.district ?? hospital.details.district,
          address: localized?.address ?? hospital.details.address,
        },
        triage: TRIAGE_KEYS.reduce<HospitalWaitingTime['triage']>((accumulator, category) => {
          const original = hospital.triage[category]
          accumulator[category] = {
            ...original,
            waitingTimeText: localizeWaitTimeText(original.waitingTimeText, languageMode),
            upperBoundText: original.upperBoundText
              ? localizeWaitTimeText(original.upperBoundText, languageMode)
              : undefined,
          }
          return accumulator
        }, { ...hospital.triage }),
      }
    })

    return withDistance
  }, [hospitals, languageMode, userLocation])

  // Decision Engine + Citywide Pulse computed across all hospitals
  const decision = useMemo(
    () => computeHospitalDecisions(displayHospitals, selectedTriageCategory),
    [displayHospitals, selectedTriageCategory],
  )

  const availableClusters = useMemo(() => {
    const unique = new Set(
      displayHospitals
        .map((hospital) => hospital.details.cluster)
        .filter((cluster): cluster is string => typeof cluster === 'string' && cluster.trim().length > 0),
    )
    const knownOrder = CLUSTER_ORDER.filter((cluster) => unique.has(cluster))
    const remaining = [...unique]
      .filter((cluster) => !CLUSTER_ORDER.includes(cluster as (typeof CLUSTER_ORDER)[number]))
      .sort((left, right) => left.localeCompare(right))
    return [...knownOrder, ...remaining]
  }, [displayHospitals])

  const isNearestSortAvailable = userLocation !== null && locationStatus === 'ready'
  const effectiveSortMode: SortMode =
    sortMode === 'nearest' && !isNearestSortAvailable ? 'fastest' : sortMode

  const visibleHospitals = useMemo(() => {
    const query = searchValue.trim().toLowerCase()
    const filtered = displayHospitals.filter((hospital) => {
      const matchesName =
        hospital.hospitalName.toLowerCase().includes(query) ||
        hospital.details.district.toLowerCase().includes(query)
      const matchesCluster = selectedCluster ? hospital.details.cluster === selectedCluster : true
      return matchesName && matchesCluster
    })

    return sortHospitals(filtered, effectiveSortMode, selectedTriageCategory, userLocation)
  }, [displayHospitals, searchValue, selectedCluster, effectiveSortMode, selectedTriageCategory, userLocation])

  const pinnedList = useMemo(() => {
    if (pinnedHospitals.length === 0) return []
    return visibleHospitals.filter((h) => {
      const canonical = canonicalNameByDisplay.get(h.hospitalName) ?? h.hospitalName
      return pinnedHospitals.includes(canonical)
    })
  }, [visibleHospitals, pinnedHospitals, canonicalNameByDisplay])

  const hasActiveFilters = searchValue.trim().length > 0 || selectedCluster.length > 0

  const clusterOptions = useMemo(
    () =>
      availableClusters.map((cluster) => ({
        value: cluster,
        label: languageMode === 'zh-HK' ? CLUSTER_NAME_ZH_HK[cluster] ?? cluster : cluster,
      })),
    [availableClusters, languageMode],
  )

  const handleToggleExpanded = useCallback((hospitalName: string) => {
    setExpandedHospitalName((currentValue) => (currentValue === hospitalName ? null : hospitalName))
    setHighlightedHospitalName(hospitalName)
  }, [])

  const handleClearFilters = useCallback(() => {
    handleSearchChange('')
    handleClusterChange('')
  }, [handleClusterChange, handleSearchChange])

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const activeNotice = useMemo<{ key: string; message: string; type: SnackbarType } | null>(() => {
    if (loading) return null
    if (isRefreshing) {
      return { key: 'refreshing', message: labels.refreshingData, type: 'info' }
    }
    if (refreshError && hospitals.length > 0) {
      return {
        key: `error:${refreshError}`,
        message: `${refreshError}. ${labels.refreshErrorSuffix}`,
        type: 'error',
      }
    }
    if (isSourceStale && hospitals.length > 0) {
      return {
        key: `stale:${sourceUpdateTime}`,
        message: labels.staleTimestamp,
        type: 'warning',
      }
    }
    return null
  }, [
    loading,
    isRefreshing,
    refreshError,
    isSourceStale,
    hospitals.length,
    sourceUpdateTime,
    labels.refreshingData,
    labels.refreshErrorSuffix,
    labels.staleTimestamp,
  ])

  const snackVisible = activeNotice !== null && dismissedNoticeKey !== activeNotice.key
  const snackMessage = activeNotice?.message ?? ''
  const snackType: SnackbarType = activeNotice?.type ?? 'info'

  const handleSnackDismiss = useCallback(() => {
    if (activeNotice) {
      setDismissedNoticeKey(activeNotice.key)
    }
  }, [activeNotice])

  const sortLabelMap: Record<SortMode, string> = {
    fastest: isZh ? '最快見醫生' : 'Time-to-Doctor',
    waiting: labels.sortWaiting,
    nearest: labels.sortNearest,
    name: labels.sortAZ,
  }

  const activeClusterLabel = selectedCluster
    ? languageMode === 'zh-HK'
      ? CLUSTER_NAME_ZH_HK[selectedCluster] ?? selectedCluster
      : selectedCluster
    : labels.filter.allClusters

  const shouldHighlightAlternatives =
    selectedTriageCategory === 'IV_V' || (decision.citywide.medianWaitMinutes ?? 0) >= 180

  const renderHospitalCard = (hospital: HospitalWaitingTime) => {
    const canonical = canonicalNameByDisplay.get(hospital.hospitalName) ?? hospital.hospitalName
    const metrics = decision.metricsByHospital.get(hospital.hospitalName)
    const trend = getHospitalTrend(
      trendSnapshots,
      canonical,
      selectedTriageCategory,
      hospital.triage[selectedTriageCategory].waitingMinutes,
    )

    return (
      <HospitalCard
        key={hospital.hospitalName}
        isDark={isDark}
        labels={labels.hospitalCard}
        languageMode={languageMode}
        hospital={hospital}
        selectedCategory={selectedTriageCategory}
        isExpanded={expandedHospitalName === hospital.hospitalName}
        isHighlighted={highlightedHospitalName === hospital.hospitalName}
        isBest={decision.bestHospital?.hospitalName === hospital.hospitalName}
        isPinned={pinnedHospitals.includes(canonical)}
        metrics={metrics}
        trend={trend}
        onToggleExpanded={() => handleToggleExpanded(hospital.hospitalName)}
        onTogglePinned={() => togglePinnedHospital(canonical)}
        onHoverChange={(hovering) => {
          if (hovering) setHighlightedHospitalName(hospital.hospitalName)
        }}
      />
    )
  }

  return (
    <div className={`min-h-[100dvh] ${activeView === 'map' ? 'pb-0 md:pb-8' : 'pb-24 md:pb-8'} ${refreshPulse ? 'refresh-pulse' : ''}`}>
      <div className="sticky top-0 z-30">
        <AppHeader
          labels={labels}
          languageMode={languageMode}
          isDark={isDark}
          loading={loading}
          isRefreshing={isRefreshing}
          activeView={activeView}
          sourceUpdateTime={sourceUpdateTime}
          countdownSeconds={countdown}
          isStale={isStale}
          toggleLanguageMode={toggleLanguageMode}
          toggleThemeMode={toggleThemeMode}
          loadData={loadData}
          handleViewChange={handleViewChange}
        />
      </div>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-4 md:px-6 md:py-5">
        {activeView === 'overview' && (
          <div className="mx-auto max-w-4xl">
            <AeOverview labels={labels.overview} />
          </div>
        )}

        {activeView === 'map' && (
          <div className="-mx-4 -mt-4 flex flex-col md:mx-0 md:mt-0 md:space-y-3">
            {/* Compact 1-row triage bar on mobile; full TriageSelector on desktop */}
            <div className="hidden md:block">
              <TriageSelector
                selectedCategory={selectedTriageCategory}
                onSelectCategory={handleTriageCategoryChange}
                languageMode={languageMode}
              />
            </div>

            <div className="md:hidden">
              <TriageSelector
                selectedCategory={selectedTriageCategory}
                onSelectCategory={handleTriageCategoryChange}
                languageMode={languageMode}
                compact
              />
            </div>

            <div className="h-[calc(100dvh-182px)] min-h-[440px] md:h-[calc(100dvh-230px)]">
              <Suspense
                fallback={
                  <div
                    className="h-full min-h-[440px] w-full animate-pulse border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]"
                    aria-hidden="true"
                  />
                }
              >
                <HospitalMap
                  hospitals={visibleHospitals}
                  selectedTriageCategory={selectedTriageCategory}
                  userLocation={userLocation}
                  locationStatus={locationStatus}
                  loading={loading}
                  error={error}
                  labels={labels}
                  languageMode={languageMode}
                  isDark={isDark}
                  highlightedHospitalName={highlightedHospitalName}
                  bestHospitalName={decision.bestHospital?.hospitalName ?? null}
                  onSelectHospital={(name) => setHighlightedHospitalName(name)}
                  fillHeight
                  edgeToEdgeMobile
                  onOpenMobileFilter={() => setIsMobileFilterSheetOpen(true)}
                  activeFilterLabel={activeClusterLabel}
                  onRefresh={() => void loadData()}
                  isRefreshing={isRefreshing}
                />
              </Suspense>
            </div>
          </div>
        )}

        {activeView === 'wait-times' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* LEFT: Decision Rail */}
            <div className="space-y-4 lg:col-span-7">
              {/* 1. Plain-Language Triage Selector + 999 Red-Flag Banner */}
              <TriageSelector
                selectedCategory={selectedTriageCategory}
                onSelectCategory={handleTriageCategoryChange}
                languageMode={languageMode}
              />

              {/* 2. Hero Time-to-Doctor Recommendation Card */}
              <DecisionHero
                recommendation={decision}
                selectedCategory={selectedTriageCategory}
                languageMode={languageMode}
                hasUserLocation={isNearestSortAvailable}
                locationStatus={locationStatus}
                onUseMyLocation={() => void handleUseMyLocation()}
                onFocusHospital={(hospital) => {
                  setExpandedHospitalName(hospital.hospitalName)
                  setHighlightedHospitalName(hospital.hospitalName)
                }}
                loading={loading}
              />

              {/* Fallback prominent GPS prompt when hospitals haven't loaded yet */}
              {!isNearestSortAvailable && (!decision.bestHospital || loading) && (
                <section className="instrument-card flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    {isZh
                      ? '開啟定位以計算各醫院車程連輪候總時間。'
                      : 'Enable location to rank hospitals by total travel + waiting time.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleUseMyLocation()}
                    disabled={locationStatus === 'locating'}
                    className="tactile-press inline-flex min-h-10 cursor-pointer items-center gap-1.5 bg-[var(--accent-signal)] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--accent-signal-hover)] disabled:opacity-50"
                  >
                    <Icon name="map-pin" className="h-3.5 w-3.5" strokeWidth={2.5} />
                    {locationStatus === 'locating' ? labels.locating : labels.useMyLocation}
                  </button>
                </section>
              )}

              {/* Active GPS strip */}
              {(userLocation !== null || (locationStatus !== 'idle' && locationStatus !== 'locating')) && (
                <div className="instrument-card flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="map-pin" className="h-3.5 w-3.5 text-[var(--accent-signal)]" />
                    {locationStatus === 'ready'
                      ? isZh
                        ? '已啟用 GPS，已自動計算預計車程 + 輪候總時間'
                        : 'GPS active — ranking by estimated travel + wait time'
                      : locationStatus === 'denied'
                        ? labels.locationPermissionDenied
                        : locationStatus === 'unsupported'
                          ? labels.locationNotSupported
                          : labels.locationFailed}
                  </span>
                  {userLocation && (
                    <button
                      type="button"
                      onClick={handleClearLocation}
                      className="cursor-pointer font-mono text-[11px] font-bold underline hover:text-[var(--ink-primary)]"
                    >
                      {labels.clearLocation}
                    </button>
                  )}
                </div>
              )}

              {/* 3. Citywide Emergency Pulse Telemetry */}
              <CitywidePulse
                stats={decision.citywide}
                languageMode={languageMode}
                loading={loading}
              />

              {/* 4. Compact Filter & Sort Instrument Bar (Desktop) */}
              <DesktopFilterBar
                languageMode={languageMode}
                searchValue={searchValue}
                selectedCluster={selectedCluster}
                clusterOptions={clusterOptions}
                clusterLabel={labels.filter.cluster}
                allClustersLabel={labels.filter.allClusters}
                effectiveSortMode={effectiveSortMode}
                isNearestSortAvailable={isNearestSortAvailable}
                sortLabelMap={sortLabelMap}
                onSearchChange={handleSearchChange}
                onClusterChange={handleClusterChange}
                onSortModeChange={handleSortModeChange}
              />

              {/* 5. Pinned Watchlist Strip */}
              {pinnedList.length > 0 && (
                <section className="space-y-2" aria-label={isZh ? '已置頂監察醫院' : 'Pinned watchlist'}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-signal)]">
                      {isZh ? `置頂監察 (${pinnedList.length})` : `WATCHLIST (${pinnedList.length})`}
                    </h2>
                  </div>
                  <div className="space-y-2">
                    {pinnedList.map((hospital) => renderHospitalCard(hospital))}
                  </div>
                </section>
              )}

              {/* 6. Ranked Hospital List */}
              <section className="space-y-2" aria-label={isZh ? '全港急症室列表' : 'Ranked hospitals'}>
                <div className="flex items-center justify-between">
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                    {isZh
                      ? `全港公立急症室 (${visibleHospitals.length}) · ${sortLabelMap[effectiveSortMode]}`
                      : `ALL PUBLIC A&E (${visibleHospitals.length}) · ${sortLabelMap[effectiveSortMode].toUpperCase()}`}
                  </h2>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="cursor-pointer font-mono text-[11px] font-bold text-[var(--accent-signal)] underline"
                    >
                      {labels.clearFilters}
                    </button>
                  )}
                </div>

                {loading &&
                  Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="instrument-card p-4 animate-pulse">
                      <div className="h-4 w-1/2 bg-[var(--bg-surface-subtle)]" />
                      <div className="mt-2 h-3 w-1/3 bg-[var(--bg-surface-subtle)]" />
                    </div>
                  ))}

                {!loading && error && (
                  <p className="border border-[var(--status-long)] bg-[var(--status-long-bg)] p-4 text-sm font-semibold text-[var(--status-long)]" role="alert">
                    {error}
                  </p>
                )}

                {!loading && !error && hospitals.length === 0 && (
                  <p className="instrument-card p-4 text-sm text-[var(--ink-secondary)]">
                    {labels.noDataFromSource}
                  </p>
                )}

                {!loading && !error && hospitals.length > 0 && visibleHospitals.length === 0 && (
                  <div className="instrument-card space-y-3 p-4 text-sm text-[var(--ink-secondary)]">
                    <p>{hasActiveFilters ? labels.noMatch : labels.noHospitals}</p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="cursor-pointer border border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                      >
                        {labels.clearFilters}
                      </button>
                    )}
                  </div>
                )}

                {!loading && !error && visibleHospitals.length > 0 && (
                  <div className="space-y-2">
                    {visibleHospitals.map((hospital) => renderHospitalCard(hospital))}
                  </div>
                )}
              </section>

              {/* 7. "Skip A&E?" 24h Private Urgent Care Escape Hatch */}
              <AlternativesPanel
                languageMode={languageMode}
                defaultOpen={shouldHighlightAlternatives}
              />

              {/* 8. Medical Data Disclaimer */}
              <footer className="border-t border-[var(--border-hairline)] pt-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                {isZh
                  ? '免責聲明：等候時間資料來自香港醫院管理局開放數據，僅供參考，並非醫療建議。實際輪候時間受即時分流及搶救個案影響；如遇危急情況，請立即致電 999。'
                  : 'Disclaimer: Waiting times are sourced from Hong Kong Hospital Authority open data for reference only and do not constitute medical advice. Actual waits vary with real-time triage; dial 999 for life-threatening emergencies.'}
              </footer>
            </div>

            {/* RIGHT: Persistent Sticky Live Map (Desktop Split-Canvas) */}
            <aside className="hidden lg:sticky lg:top-[82px] lg:col-span-5 lg:block lg:h-[calc(100dvh-104px)]">
              <Suspense
                fallback={
                  <div
                    className="h-full min-h-[480px] w-full animate-pulse border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]"
                    aria-hidden="true"
                  />
                }
              >
                <HospitalMap
                  hospitals={visibleHospitals}
                  selectedTriageCategory={selectedTriageCategory}
                  userLocation={userLocation}
                  locationStatus={locationStatus}
                  loading={loading}
                  error={error}
                  labels={labels}
                  languageMode={languageMode}
                  isDark={isDark}
                  highlightedHospitalName={highlightedHospitalName}
                  bestHospitalName={decision.bestHospital?.hospitalName ?? null}
                  onSelectHospital={(name) => {
                    setExpandedHospitalName(name)
                    setHighlightedHospitalName(name)
                  }}
                  fillHeight
                />
              </Suspense>
            </aside>
          </div>
        )}
      </main>

      <MobileBottomControls
        activeView={activeView}
        labels={labels}
        searchValue={searchValue}
        selectedCluster={selectedCluster}
        clusterOptions={clusterOptions}
        activeClusterLabel={activeClusterLabel}
        effectiveSortMode={effectiveSortMode}
        isNearestSortAvailable={isNearestSortAvailable}
        sortLabelMap={sortLabelMap}
        loading={loading}
        isRefreshing={isRefreshing}
        showScrollTop={showScrollTop}
        isFilterSheetOpen={isMobileFilterSheetOpen}
        isSortSheetOpen={isMobileSortSheetOpen}
        onSearchChange={handleSearchChange}
        onClusterChange={handleClusterChange}
        onSortModeChange={handleSortModeChange}
        onRefresh={() => void loadData()}
        onSetFilterSheetOpen={setIsMobileFilterSheetOpen}
        onSetSortSheetOpen={setIsMobileSortSheetOpen}
      />

      <Snackbar
        message={snackMessage}
        type={snackType}
        visible={snackVisible}
        onDismiss={handleSnackDismiss}
      />
    </div>
  )
}

export default App

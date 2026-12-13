import { useCallback, useEffect, useState } from 'react'

export type LanguageMode = 'en' | 'zh-HK'
export type ThemeMode = 'light' | 'dark'

const LANGUAGE_STORAGE_KEY = 'ewt_language_mode'
const THEME_STORAGE_KEY = 'ewt_theme_mode'
const PINNED_STORAGE_KEY = 'ewt_pinned_hospitals'

function safeGetItem(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSetItem(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function useSettings() {
  const [languageMode, setLanguageMode] = useState<LanguageMode>(() => {
    const savedValue = safeGetItem(LANGUAGE_STORAGE_KEY)
    return savedValue === 'zh-HK' ? 'zh-HK' : 'en'
  })

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = safeGetItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
    return 'light'
  })

  const [pinnedHospitals, setPinnedHospitals] = useState<string[]>(() => {
    const raw = safeGetItem(PINNED_STORAGE_KEY)
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw) as unknown
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 3) : []
    } catch {
      return []
    }
  })

  const toggleLanguageMode = useCallback(() => {
    setLanguageMode((currentMode) => (currentMode === 'en' ? 'zh-HK' : 'en'))
  }, [])

  const toggleThemeMode = useCallback(() => {
    setThemeMode((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])

  const togglePinnedHospital = useCallback((hospitalId: string) => {
    setPinnedHospitals((current) => {
      if (current.includes(hospitalId)) {
        return current.filter((item) => item !== hospitalId)
      }
      return [hospitalId, ...current].slice(0, 3)
    })
  }, [])

  useEffect(() => {
    safeSetItem(LANGUAGE_STORAGE_KEY, languageMode)
  }, [languageMode])

  useEffect(() => {
    safeSetItem(THEME_STORAGE_KEY, themeMode)
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', themeMode === 'dark')
      const metaTheme = document.querySelector('meta[name="theme-color"]')
      if (metaTheme) {
        metaTheme.setAttribute('content', themeMode === 'dark' ? '#0B0E11' : '#F3F2EE')
      }
    }
  }, [themeMode])

  useEffect(() => {
    safeSetItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedHospitals))
  }, [pinnedHospitals])

  return {
    languageMode,
    themeMode,
    isDark: themeMode === 'dark',
    pinnedHospitals,
    toggleLanguageMode,
    toggleThemeMode,
    togglePinnedHospital,
    setLanguageMode,
  }
}

import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useSettings } from './useSettings'

describe('useSettings hook', () => {
  beforeEach(() => {
    window.localStorage.clear()

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  it('should initialize with default states (Daylight mode + English)', () => {
    const { result } = renderHook(() => useSettings())

    expect(result.current.languageMode).toBe('en')
    expect(result.current.isDark).toBe(false)
    expect(result.current.pinnedHospitals).toEqual([])
  })

  it('should toggle language mode and theme mode correctly', () => {
    const { result } = renderHook(() => useSettings())

    act(() => {
      result.current.toggleLanguageMode()
      result.current.toggleThemeMode()
    })

    expect(result.current.languageMode).toBe('zh-HK')
    expect(window.localStorage.getItem('ewt_language_mode')).toBe('zh-HK')
    expect(result.current.isDark).toBe(true)
    expect(window.localStorage.getItem('ewt_theme_mode')).toBe('dark')

    act(() => {
      result.current.toggleLanguageMode()
      result.current.toggleThemeMode()
    })

    expect(result.current.languageMode).toBe('en')
    expect(result.current.isDark).toBe(false)
  })

  it('should initialize from localStorage if available', () => {
    window.localStorage.setItem('ewt_language_mode', 'zh-HK')
    window.localStorage.setItem('ewt_theme_mode', 'dark')

    const { result } = renderHook(() => useSettings())

    expect(result.current.languageMode).toBe('zh-HK')
    expect(result.current.isDark).toBe(true)
  })
})

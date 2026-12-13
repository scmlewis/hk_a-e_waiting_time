import '@testing-library/jest-dom'

// Ensure localStorage works reliably across Node 26+ and jsdom test environments
if (typeof window !== 'undefined') {
  const createMemoryStorage = (): Storage => {
    let store: Record<string, string> = {}
    return {
      get length() {
        return Object.keys(store).length
      },
      clear() {
        store = {}
      },
      getItem(key: string) {
        return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null
      },
      key(index: number) {
        return Object.keys(store)[index] ?? null
      },
      removeItem(key: string) {
        delete store[key]
      },
      setItem(key: string, value: string) {
        store[key] = String(value)
      },
    }
  }

  let needsPolyfill = false
  try {
    if (!window.localStorage || typeof window.localStorage.getItem !== 'function') {
      needsPolyfill = true
    } else {
      window.localStorage.getItem('__test__')
    }
  } catch {
    needsPolyfill = true
  }

  if (needsPolyfill) {
    Object.defineProperty(window, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    })
  }
}

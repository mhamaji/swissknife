import { useState, useEffect } from 'react'

/**
 * Like useState but syncs the value to localStorage.
 * @param {string} key  - localStorage key
 * @param {*} initial   - default value if nothing is stored
 */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw !== null ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // quota exceeded or private mode — silently ignore
    }
  }, [key, value])

  return [value, setValue]
}

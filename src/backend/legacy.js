import { KEYS } from './keys.js'

export function hasLocalStorage() {
  try {
    return typeof localStorage !== 'undefined'
  } catch {
    return false
  }
}

export function readLegacyLocalStorage() {
  if (!hasLocalStorage()) return null
  const out = Object.create(null)
  let found = false
  Object.values(KEYS).forEach((key) => {
    const raw = localStorage.getItem(key)
    if (raw == null) return
    try {
      out[key] = JSON.parse(raw)
      found = true
    } catch {
      /* skip corrupt key */
    }
  })
  return found ? out : null
}

export function clearLegacyLocalStorage() {
  if (!hasLocalStorage()) return
  Object.values(KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
  })
}

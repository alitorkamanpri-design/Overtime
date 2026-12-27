const KEYS = {
  settings: 'ow_settings',
  overtimes: 'ow_overtimes',
  reminders: 'ow_reminders',
  shiftTemplates: 'ow_shift_templates',
  meta: 'ow_meta',
}

export function readRaw(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeRaw(key, value) {
  if (value == null) localStorage.removeItem(key)
  else localStorage.setItem(key, value)
}

export function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return structuredClone(fallback)
    return JSON.parse(raw)
  } catch {
    return structuredClone(fallback)
  }
}

export function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function removeKey(key) {
  localStorage.removeItem(key)
}

export function clearAppStorage() {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key))
}

export { KEYS }

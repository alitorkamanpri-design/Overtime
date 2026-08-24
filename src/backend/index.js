import { KEYS } from './keys.js'
import { idbClear, idbGetAll, idbSet, isIndexedDbAvailable, openKvDb } from './indexeddb.js'
import { clearOpfsSnapshot, isOpfsAvailable, readOpfsSnapshot, writeOpfsSnapshot } from './opfs.js'
import { estimateStorage, requestPersistentStorage } from './persist.js'
import { clearLegacyLocalStorage, hasLocalStorage, readLegacyLocalStorage } from './legacy.js'
import { createMemoryBackend } from './memory.js'

export { KEYS } from './keys.js'
export { createMemoryBackend } from './memory.js'

const OPFS_DEBOUNCE_MS = 400

function clone(value) {
  if (value === undefined) return undefined
  return structuredClone(value)
}

function hasAppData(cache) {
  return cache[KEYS.meta] != null || cache[KEYS.settings] != null
}

function createWriteQueue() {
  const chains = new Map()
  return (key, task) => {
    const prev = chains.get(key) || Promise.resolve()
    const next = prev.then(task, task)
    chains.set(key, next)
    return next
  }
}

export async function createDeviceBackend() {
  const cache = Object.create(null)
  const enqueue = createWriteQueue()
  let db = null
  let driver = 'memory'
  let persistSupported = false
  let persisted = false
  let opfsEnabled = isOpfsAvailable()
  let opfsTimer = null

  if (isIndexedDbAvailable()) {
    try {
      db = await openKvDb()
      const stored = await idbGetAll(db)
      Object.assign(cache, stored)
      driver = 'indexeddb'
    } catch (err) {
      console.warn('[overtime] IndexedDB unavailable, falling back', err)
      db = null
    }
  }

  if (!hasAppData(cache)) {
    const opfs = await readOpfsSnapshot()
    if (opfs && hasAppData(opfs)) {
      Object.assign(cache, opfs)
    }
  }

  if (!hasAppData(cache)) {
    const legacy = readLegacyLocalStorage()
    if (legacy && hasAppData(legacy)) {
      Object.assign(cache, legacy)
    }
  }

  if (driver !== 'indexeddb' && hasLocalStorage()) {
    driver = hasAppData(cache) ? 'localStorage' : 'memory'
  }

  const persistState = await requestPersistentStorage()
  persistSupported = persistState.supported
  persisted = persistState.persisted

  if (driver === 'indexeddb' && db) {
    const keys = Object.keys(cache)
    for (const key of keys) {
      try {
        await idbSet(db, key, cache[key])
      } catch (err) {
        console.warn('[overtime] IndexedDB hydrate write failed', err)
      }
    }
    if (hasAppData(cache)) clearLegacyLocalStorage()
  } else if (driver === 'localStorage' && hasAppData(cache)) {
    Object.entries(cache).forEach(([key, value]) => {
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch (err) {
        console.warn('[overtime] localStorage fallback write failed', err)
      }
    })
  }

  const flushOpfs = () => {
    if (!opfsEnabled) return
    writeOpfsSnapshot(clone(cache)).then((ok) => {
      opfsEnabled = opfsEnabled && ok
    })
  }

  const scheduleOpfs = () => {
    if (!opfsEnabled) return
    if (opfsTimer) clearTimeout(opfsTimer)
    opfsTimer = setTimeout(flushOpfs, OPFS_DEBOUNCE_MS)
  }

  if (hasAppData(cache)) flushOpfs()

  async function persistKey(key) {
    const value = cache[key]
    if (driver === 'indexeddb' && db) {
      await idbSet(db, key, value)
    } else if (hasLocalStorage()) {
      localStorage.setItem(key, JSON.stringify(value))
      if (driver === 'memory') driver = 'localStorage'
    }
    scheduleOpfs()
  }

  return {
    get driver() {
      return driver
    },
    get persisted() {
      return persisted
    },
    persistSupported,
    opfsEnabled,

    get(key, fallback) {
      if (!Object.prototype.hasOwnProperty.call(cache, key)) return clone(fallback)
      return clone(cache[key])
    },

    async set(key, value) {
      cache[key] = clone(value)
      await enqueue(key, () => persistKey(key))
      return cache[key]
    },

    async clear() {
      Object.keys(cache).forEach((key) => {
        delete cache[key]
      })
      if (opfsTimer) {
        clearTimeout(opfsTimer)
        opfsTimer = null
      }
      if (db) await idbClear(db)
      clearLegacyLocalStorage()
      await clearOpfsSnapshot()
    },

    snapshot() {
      return clone(cache)
    },

    getInfo() {
      return {
        driver,
        persisted,
        persistSupported,
        opfsEnabled,
        usage: null,
        quota: null,
      }
    },

    async refreshEstimate() {
      const est = await estimateStorage()
      return {
        driver,
        persisted,
        persistSupported,
        opfsEnabled,
        usage: est.usage,
        quota: est.quota,
      }
    },
  }
}

export async function createBackend() {
  try {
    return await createDeviceBackend()
  } catch (err) {
    console.warn('[overtime] device backend failed, using memory', err)
    return createMemoryBackend()
  }
}

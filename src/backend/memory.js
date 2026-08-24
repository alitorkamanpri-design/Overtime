function clone(value) {
  if (value === undefined) return undefined
  return structuredClone(value)
}

export function createMemoryBackend(initial = {}) {
  const cache = clone(initial) || Object.create(null)

  return {
    driver: 'memory',
    persisted: false,
    persistSupported: false,
    opfsEnabled: false,

    get(key, fallback) {
      if (!Object.prototype.hasOwnProperty.call(cache, key)) return clone(fallback)
      return clone(cache[key])
    },

    async set(key, value) {
      cache[key] = clone(value)
      return cache[key]
    },

    async clear() {
      Object.keys(cache).forEach((key) => {
        delete cache[key]
      })
    },

    snapshot() {
      return clone(cache)
    },

    getInfo() {
      return {
        driver: 'memory',
        persisted: false,
        persistSupported: false,
        opfsEnabled: false,
        usage: null,
        quota: null,
      }
    },
  }
}

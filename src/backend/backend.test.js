import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createMemoryBackend } from './memory.js'
import { KEYS } from './keys.js'

describe('memory backend', () => {
  it('round-trips JSON values and isolates clones', async () => {
    const store = createMemoryBackend()
    const payload = { hourlyRate: 120000, displayName: 'علی' }
    await store.set(KEYS.settings, payload)
    payload.hourlyRate = 1
    const read = store.get(KEYS.settings, null)
    assert.equal(read.hourlyRate, 120000)
    read.displayName = 'دیگر'
    assert.equal(store.get(KEYS.settings).displayName, 'علی')
  })

  it('returns fallback for missing keys and clears data', async () => {
    const store = createMemoryBackend()
    assert.deepEqual(store.get(KEYS.overtimes, []), [])
    await store.set(KEYS.overtimes, [{ id: 'ot_1' }])
    await store.clear()
    assert.deepEqual(store.get(KEYS.overtimes, []), [])
    assert.equal(store.getInfo().driver, 'memory')
  })
})

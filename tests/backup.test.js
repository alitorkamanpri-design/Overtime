import assert from 'node:assert/strict'
import test from 'node:test'

const mem = new Map()

globalThis.localStorage = {
  getItem: (key) => (mem.has(key) ? mem.get(key) : null),
  setItem: (key, value) => mem.set(key, String(value)),
  removeItem: (key) => mem.delete(key),
  clear: () => mem.clear(),
  key: (index) => [...mem.keys()][index] ?? null,
  get length() {
    return mem.size
  },
}

globalThis.window = {
  matchMedia: () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }),
}

globalThis.document = {
  documentElement: {
    style: {},
    setAttribute() {},
  },
  head: { appendChild() {} },
  querySelector() {
    return { setAttribute() {} }
  },
  createElement() {
    return { setAttribute() {} }
  },
}

globalThis.getComputedStyle = () => ({
  getPropertyValue: () => '#1e3a5f',
})

const { api } = await import('../src/api/api.js')

const KEYS = ['ow_settings', 'ow_overtimes', 'ow_reminders', 'ow_shift_templates', 'ow_meta']

function dump() {
  return Object.fromEntries(KEYS.map((key) => [key, localStorage.getItem(key)]))
}

function seedCurrent() {
  localStorage.clear()
  localStorage.setItem(
    'ow_settings',
    JSON.stringify({
      displayName: 'تست',
      hourlyRate: 50000,
      holidayMultiplier: 1.5,
      theme: 'light',
      timeStepMinutes: 15,
      currencyLabel: 'تومان',
    }),
  )
  localStorage.setItem(
    'ow_overtimes',
    JSON.stringify([
      {
        id: 'keep',
        dateJalali: '1404-09-01',
        startTime: '08:00',
        endTime: '10:00',
        isHoliday: false,
        note: 'فعلی',
        rateApplied: 50000,
        multiplierApplied: 1.5,
        normalHours: 2,
        holidayHours: 0,
        amount: 100000,
      },
    ]),
  )
  localStorage.setItem(
    'ow_reminders',
    JSON.stringify([{ id: 'note-keep', text: 'یادداشت فعلی', hasCheckbox: false, done: false }]),
  )
  localStorage.setItem('ow_meta', JSON.stringify({ seeded: true, version: 2, onboardingDone: true }))
}

test('backup roundtrip keeps settings, overtime, reminders and meta', async () => {
  seedCurrent()
  const file = await api.exportBackup()
  const payload = JSON.parse(await file.blob.text())
  assert.equal(payload.app, 'overtime-pwa')
  assert.equal(payload.schemaVersion, 2)
  assert.equal(typeof payload.exportedAt, 'string')
  assert.deepEqual(payload.shiftTemplates, [])
  assert.equal(payload.overtimes[0].id, 'keep')

  localStorage.setItem('ow_settings', JSON.stringify({ hourlyRate: 1, holidayMultiplier: 1.5, theme: 'dark' }))
  await api.restoreBackup(payload)
  assert.equal(api.getSettings().displayName, 'تست')
  assert.equal(api.getSettings().hourlyRate, 50000)
  assert.equal(api.listOvertimes()[0].note, 'فعلی')
  assert.equal(api.listReminders()[0].text, 'یادداشت فعلی')
})

test('an invalid backup does not change current data', async () => {
  seedCurrent()
  const before = dump()
  await assert.rejects(
    () =>
      api.restoreBackup({
        app: 'overtime-pwa',
        schemaVersion: 2,
        settings: { hourlyRate: -5, holidayMultiplier: 1.5 },
        overtimes: [],
        reminders: [],
      }),
    /نرخ ساعتی/,
  )
  assert.deepEqual(dump(), before)
})

test('duplicate ids, bad dates, NaN and a newer schema are rejected intact', async () => {
  seedCurrent()
  const before = dump()
  const base = {
    app: 'overtime-pwa',
    schemaVersion: 2,
    settings: { hourlyRate: 1000, holidayMultiplier: 1.5 },
    reminders: [],
  }
  const entry = {
    id: 'a',
    dateJalali: '1404-10-01',
    startTime: '18:00',
    endTime: '20:00',
    isHoliday: false,
    note: '',
  }
  await assert.rejects(() =>
    api.restoreBackup({
      ...base,
      overtimes: [entry, { ...entry }],
    }),
  )
  await assert.rejects(() =>
    api.restoreBackup({
      ...base,
      overtimes: [{ ...entry, dateJalali: '1404-13-40' }],
    }),
  )
  await assert.rejects(() =>
    api.restoreBackup({
      ...base,
      overtimes: [{ ...entry, amount: 'عدد' }],
    }),
  )
  await assert.rejects(() =>
    api.restoreBackup({
      ...base,
      schemaVersion: 9,
      overtimes: [],
    }),
  )
  await assert.rejects(() =>
    api.restoreBackup({
      ...base,
      settings: { hourlyRate: 1000, holidayMultiplier: 0 },
      overtimes: [],
    }),
  )
  assert.deepEqual(dump(), before)
})

test('old backup migrates snapshots without dropping records or unknown fields', async () => {
  seedCurrent()
  const old = {
    app: 'overtime-pwa',
    schemaVersion: 1,
    exportedAt: '2026-01-01T00:00:00.000Z',
    settings: {
      hourlyRate: 100000,
      holidayMultiplier: 1.4,
      theme: 'system',
      workplaceCode: 'kept-setting',
    },
    overtimes: [
      {
        id: 'legacy',
        dateJalali: '1404-10-01',
        startTime: '18:00',
        endTime: '20:00',
        isHoliday: false,
        note: 'قدیمی',
        extraField: 'keep-me',
      },
    ],
    reminders: [{ id: 'r1', text: 'یادداشت قدیمی', hasCheckbox: true, done: false }],
    meta: { version: 1, seeded: true, onboardingDone: true },
  }
  await api.restoreBackup(old)
  const first = api.listOvertimes()
  assert.equal(first.length, 1)
  assert.equal(first[0].id, 'legacy')
  assert.equal(first[0].amount, 200000)
  assert.equal(first[0].rateApplied, 100000)
  assert.equal(first[0].extraField, 'keep-me')
  assert.equal(api.getSettings().workplaceCode, 'kept-setting')
  assert.equal(api.getMeta().version, 2)

  const once = JSON.stringify(api.listOvertimes())
  await api.restoreBackup(old)
  assert.equal(JSON.stringify(api.listOvertimes()), once)
  assert.equal(api.getMeta().version, 2)
})

test('a failed write rolls the previous data back', async () => {
  seedCurrent()
  const before = dump()
  const original = localStorage.setItem
  let armed = true
  localStorage.setItem = (key, value) => {
    if (armed && key === 'ow_reminders') {
      armed = false
      throw new Error('quota')
    }
    original(key, value)
  }
  try {
    await assert.rejects(() =>
      api.restoreBackup({
        app: 'overtime-pwa',
        schemaVersion: 2,
        settings: { hourlyRate: 10, holidayMultiplier: 1.5, theme: 'dark' },
        overtimes: [],
        reminders: [],
      }),
    )
  } finally {
    localStorage.setItem = original
  }
  assert.deepEqual(dump(), before)
  assert.equal(api.listOvertimes()[0].id, 'keep')
})

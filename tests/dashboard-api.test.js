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

function seedDashboard() {
  localStorage.clear()
  localStorage.setItem(
    'ow_settings',
    JSON.stringify({
      displayName: 'تست',
      hourlyRate: 999_000,
      holidayMultiplier: 2,
      theme: 'light',
      timeStepMinutes: 15,
      currencyLabel: 'تومان',
    }),
  )
  localStorage.setItem(
    'ow_overtimes',
    JSON.stringify([
      {
        id: 'prev',
        dateJalali: '1405-09-10',
        startTime: '18:00',
        endTime: '20:00',
        isHoliday: false,
        note: '',
        rateApplied: 100_000,
        multiplierApplied: 1.5,
        normalHours: 2,
        holidayHours: 0,
        amount: 200_000,
      },
      {
        id: 'cur-a',
        dateJalali: '1405-10-02',
        startTime: '18:00',
        endTime: '21:00',
        isHoliday: false,
        note: '',
        rateApplied: 100_000,
        multiplierApplied: 1.5,
        normalHours: 3,
        holidayHours: 0,
        amount: 300_000,
      },
      {
        id: 'cur-b',
        dateJalali: '1405-10-02',
        startTime: '22:00',
        endTime: '23:00',
        isHoliday: true,
        note: '',
        rateApplied: 100_000,
        multiplierApplied: 1.5,
        normalHours: 0,
        holidayHours: 1,
        amount: 150_000,
      },
    ]),
  )
  localStorage.setItem('ow_reminders', JSON.stringify([]))
  localStorage.setItem('ow_shift_templates', JSON.stringify([]))
  localStorage.setItem(
    'ow_meta',
    JSON.stringify({ seeded: true, version: 2, onboardingDone: true }),
  )
}

test('dashboardStats uses snapshots and compares with the previous month', async () => {
  seedDashboard()
  await api.init()
  const dash = api.dashboardStats('1405-10')
  assert.equal(dash.current.amount, 450_000)
  assert.equal(dash.current.workDays, 1)
  assert.equal(dash.current.totalHours, 4)
  assert.equal(dash.current.averageHours, 4)
  assert.equal(dash.previous.amount, 200_000)
  assert.equal(dash.comparison.available, true)
  assert.equal(dash.comparison.amountDelta, 250_000)
  assert.equal(dash.comparison.amountPercent, 125)
  assert.equal(dash.trend.length, 6)
  assert.equal(dash.trend.at(-1).yearMonth, '1405-10')
  assert.equal(dash.trendHasData, true)
})

test('dashboardStats hides comparison when previous month is empty', async () => {
  seedDashboard()
  await api.init()
  const dash = api.dashboardStats('1405-09')
  assert.equal(dash.current.count, 1)
  assert.equal(dash.comparison.available, false)
  assert.equal(dash.comparison.reason, 'no-previous-data')
})

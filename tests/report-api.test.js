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

function seed() {
  localStorage.clear()
  localStorage.setItem(
    'ow_settings',
    JSON.stringify({
      displayName: 'تست',
      hourlyRate: 999000,
      holidayMultiplier: 2,
      theme: 'light',
      timeStepMinutes: 15,
      currencyLabel: 'تومان',
      suggestHolidays: true,
    }),
  )
  localStorage.setItem(
    'ow_overtimes',
    JSON.stringify([
      {
        id: 'a',
        dateJalali: '1405-10-02',
        startTime: '18:00',
        endTime: '20:00',
        isHoliday: true,
        note: 'قبل',
        rateApplied: 100000,
        multiplierApplied: 1.5,
        normalHours: 0,
        holidayHours: 2,
        amount: 300000,
      },
      {
        id: 'b',
        dateJalali: '1405-10-06',
        startTime: '18:00',
        endTime: '21:00',
        isHoliday: false,
        note: 'بعد',
        rateApplied: 100000,
        multiplierApplied: 1.5,
        normalHours: 3,
        holidayHours: 0,
        amount: 300000,
      },
    ]),
  )
  localStorage.setItem('ow_reminders', JSON.stringify([]))
  localStorage.setItem('ow_shift_templates', JSON.stringify([]))
  localStorage.setItem('ow_meta', JSON.stringify({ seeded: true, version: 2, onboardingDone: true }))
}

test('month report totals match dashboard stats for the same month', async () => {
  seed()
  await api.init()
  const report = api.buildReport({ type: 'month', yearMonth: '1405-10' })
  const dash = api.monthStats('1405-10')
  assert.equal(report.stats.amount, dash.amount)
  assert.equal(report.stats.totalHours, dash.totalHours)
  assert.equal(report.stats.count, 2)
  assert.equal(report.rows[0].amount, 300000)
})

test('custom report keeps only records inside the inclusive range', async () => {
  seed()
  await api.init()
  const report = api.buildReport({ type: 'custom', from: '1405-10-06', to: '1405-10-06' })
  assert.equal(report.rows.length, 1)
  assert.equal(report.rows[0].id, 'b')
  assert.equal(report.stats.amount, api.rangeStats('1405-10-06', '1405-10-06').amount)
})

test('empty report stays empty and export still builds a file', async () => {
  seed()
  await api.init()
  const report = api.buildReport({ type: 'day', date: '1405-10-07' })
  assert.equal(report.rows.length, 0)
  assert.equal(report.stats.amount, 0)
  const file = await api.exportReport({ type: 'day', date: '1405-10-07' }, 'csv')
  const bytes = new Uint8Array(await file.blob.arrayBuffer())
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf])
  const text = new TextDecoder('utf-8').decode(bytes)
  assert.match(text, /تاریخ,شروع,پایان/)
})

test('shift templates persist and reminders can be archived', async () => {
  seed()
  await api.init()
  const template = await api.createShiftTemplate({ name: 'عصر', startTime: '15:00', endTime: '23:00' })
  assert.equal(api.listShiftTemplates()[0].id, template.id)
  const note = await api.createReminder({ text: 'کار باز', hasCheckbox: true })
  await api.toggleReminder(note.id, true)
  const archived = await api.archiveDoneReminders()
  assert.equal(archived, 1)
  assert.equal(api.listReminders({ filter: 'active' }).length, 0)
  assert.equal(api.listReminders({ filter: 'archived' }).length, 1)
})

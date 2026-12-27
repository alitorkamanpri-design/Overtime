import assert from 'node:assert/strict'
import test from 'node:test'
import {
  averageHoursPerWorkDay,
  buildMonthKpis,
  compareMonthKpis,
  formatHoursDelta,
  formatPercentDelta,
  uniqueWorkDays,
} from '../src/core/calc.js'
import { recentMonthKeys } from '../src/core/jalali.js'

const settings = { hourlyRate: 100_000, holidayMultiplier: 1.5, currencyLabel: 'تومان' }

function entry(partial) {
  return {
    dateJalali: '1405-10-01',
    startTime: '18:00',
    endTime: '21:00',
    isHoliday: false,
    rateApplied: 100_000,
    multiplierApplied: 1.5,
    normalHours: 3,
    holidayHours: 0,
    amount: 300_000,
    ...partial,
  }
}

test('unique work days ignore duplicate dates and missing dates', () => {
  assert.equal(
    uniqueWorkDays([
      entry({ dateJalali: '1405-10-01' }),
      entry({ dateJalali: '1405-10-01', startTime: '22:00', endTime: '23:00' }),
      entry({ dateJalali: '1405-10-03' }),
      { startTime: '10:00', endTime: '12:00' },
    ]),
    2,
  )
})

test('average hours uses unique work days, not record count', () => {
  const kpis = buildMonthKpis(
    [
      entry({ dateJalali: '1405-10-01', normalHours: 3, amount: 300_000 }),
      entry({
        dateJalali: '1405-10-01',
        startTime: '22:00',
        endTime: '23:00',
        normalHours: 1,
        amount: 100_000,
      }),
      entry({ dateJalali: '1405-10-02', normalHours: 4, amount: 400_000 }),
    ],
    settings,
  )
  assert.equal(kpis.count, 3)
  assert.equal(kpis.workDays, 2)
  assert.equal(kpis.totalHours, 8)
  assert.equal(kpis.averageHours, 4)
  assert.equal(kpis.amount, 800_000)
})

test('month KPIs read snapshot amounts instead of current settings', () => {
  const kpis = buildMonthKpis(
    [
      entry({
        rateApplied: 80_000,
        amount: 240_000,
        normalHours: 3,
      }),
    ],
    { hourlyRate: 200_000, holidayMultiplier: 2 },
  )
  assert.equal(kpis.amount, 240_000)
})

test('empty month has zero KPIs and zero average', () => {
  const kpis = buildMonthKpis([], settings)
  assert.deepEqual(kpis, {
    normalHours: 0,
    holidayHours: 0,
    totalHours: 0,
    amount: 0,
    count: 0,
    workDays: 0,
    averageHours: 0,
  })
  assert.equal(averageHoursPerWorkDay(10, 0), 0)
})

test('comparison is unavailable when the previous month has no data', () => {
  const current = buildMonthKpis([entry()], settings)
  const previous = buildMonthKpis([], settings)
  const comparison = compareMonthKpis(current, previous)
  assert.equal(comparison.available, false)
  assert.equal(comparison.reason, 'no-previous-data')
  assert.equal(comparison.amountPercent, null)
  assert.equal(comparison.amountDelta, null)
})

test('comparison reports amount percent and hour delta against previous month', () => {
  const current = buildMonthKpis(
    [entry({ normalHours: 6, amount: 600_000, startTime: '16:00', endTime: '22:00' })],
    settings,
  )
  const previous = buildMonthKpis(
    [entry({ dateJalali: '1405-09-01', normalHours: 4, amount: 400_000, endTime: '22:00' })],
    settings,
  )
  const comparison = compareMonthKpis(current, previous)
  assert.equal(comparison.available, true)
  assert.equal(comparison.amountDelta, 200_000)
  assert.equal(comparison.amountPercent, 50)
  assert.equal(comparison.hoursDelta, 2)
  assert.equal(comparison.amountDirection, 'up')
  assert.equal(formatHoursDelta(comparison.hoursDelta), '+2')
  assert.equal(formatPercentDelta(comparison.amountPercent), '+۵۰٪')
})

test('zero previous amount keeps numeric delta and omits percent', () => {
  const current = buildMonthKpis([entry({ amount: 150_000 })], settings)
  const previous = buildMonthKpis(
    [entry({ dateJalali: '1405-09-02', amount: 0, rateApplied: 0 })],
    settings,
  )
  const comparison = compareMonthKpis(current, previous)
  assert.equal(comparison.available, true)
  assert.equal(comparison.reason, 'previous-amount-zero')
  assert.equal(comparison.amountDelta, 150_000)
  assert.equal(comparison.amountPercent, null)
})

test('recent month keys wrap across Jalali years', () => {
  assert.deepEqual(recentMonthKeys('1405-02', 4), ['1404-11', '1404-12', '1405-01', '1405-02'])
})

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  absoluteMinuteRange,
  buildSnapshot,
  calcAmount,
  durationHours,
  formatMoney,
  intervalsOverlap,
  rangesOverlap,
  resolveEntryAmounts,
} from '../src/core/calc.js'
import { jalaliToEpochDay } from '../src/core/jalali.js'

const settings = { hourlyRate: 100_000, holidayMultiplier: 1.4, currencyLabel: 'تومان' }

function range(date, start, end) {
  return absoluteMinuteRange(jalaliToEpochDay(date), start, end)
}

test('18:00 to 21:30 is 3.5 hours at the base rate', () => {
  const row = calcAmount({ startTime: '18:00', endTime: '21:30', isHoliday: false }, settings)
  assert.equal(row.totalHours, 3.5)
  assert.equal(row.normalHours, 3.5)
  assert.equal(row.holidayHours, 0)
  assert.equal(row.amount, 350_000)
})

test('22:00 to 02:00 crosses midnight as 4 hours on the start date', () => {
  const row = calcAmount({ startTime: '22:00', endTime: '02:00', isHoliday: false }, settings)
  assert.equal(durationHours('22:00', '02:00'), 4)
  assert.equal(row.amount, 400_000)
})

test('equal start and end is a 24 hour span, not a silent zero', () => {
  assert.equal(durationHours('08:00', '08:00'), 24)
})

test('zero rate stores a zero amount', () => {
  const row = calcAmount(
    { startTime: '18:00', endTime: '20:00', isHoliday: false },
    { hourlyRate: 0, holidayMultiplier: 1.4 },
  )
  assert.equal(row.amount, 0)
  assert.equal(row.rateApplied, 0)
})

test('holiday multiplier applies to the whole record', () => {
  const row = calcAmount({ startTime: '18:00', endTime: '20:00', isHoliday: true }, settings)
  assert.equal(row.holidayHours, 2)
  assert.equal(row.normalHours, 0)
  assert.equal(row.amount, 280_000)
  assert.equal(row.multiplierApplied, 1.4)
})

test('a later rate or multiplier does not change a stored snapshot', () => {
  const saved = {
    startTime: '18:00',
    endTime: '20:00',
    isHoliday: false,
    ...buildSnapshot({ startTime: '18:00', endTime: '20:00', isHoliday: false }, settings),
  }
  const later = resolveEntryAmounts(saved, { hourlyRate: 250_000, holidayMultiplier: 2 })
  assert.equal(later.amount, 200_000)
  assert.equal(later.rateApplied, 100_000)
})

test('a record without a snapshot is recalculated from current settings', () => {
  const legacy = { startTime: '18:00', endTime: '19:00', isHoliday: false }
  const row = resolveEntryAmounts(legacy, settings)
  assert.equal(row.amount, 100_000)
})

test('ten minutes rounds duration to 2 decimal hours and money to whole toman on display', () => {
  const row = calcAmount({ startTime: '18:00', endTime: '18:10', isHoliday: false }, settings)
  assert.equal(row.totalHours, 0.17)
  assert.equal(row.amount, 17_000)
  assert.equal(formatMoney(row.amount, 'تومان'), `${(17000).toLocaleString('fa-IR')} تومان`)
})

test('same-day overlap and adjacent shifts', () => {
  assert.equal(rangesOverlap('18:00', '21:00', '20:00', '22:00'), true)
  assert.equal(rangesOverlap('18:00', '21:00', '21:00', '23:00'), false)
})

test('overnight shift overlaps the next calendar day and does not collide with an adjacent start', () => {
  const night = range('1404-10-01', '22:00', '02:00')
  const nextMorning = range('1404-10-02', '01:00', '03:00')
  const adjacent = range('1404-10-02', '02:00', '04:00')
  const previous = range('1404-09-30', '20:00', '22:00')
  assert.equal(intervalsOverlap(night, nextMorning), true)
  assert.equal(intervalsOverlap(night, adjacent), false)
  assert.equal(intervalsOverlap(night, previous), false)
  assert.equal(jalaliToEpochDay('1404-10-02') - jalaliToEpochDay('1404-10-01'), 1)
})

test('invalid jalali date does not produce a range', () => {
  assert.equal(jalaliToEpochDay('1404-13-01'), null)
  assert.equal(absoluteMinuteRange(null, '18:00', '20:00'), null)
})

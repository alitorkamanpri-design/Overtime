import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSnapshot,
  calcAmount,
  durationHours,
  formatHours,
  formatMoney,
  rangesOverlap,
} from './calc.js'

describe('calc engine', () => {
  it('counts overnight shifts across midnight', () => {
    assert.equal(durationHours('22:00', '01:30'), 3.5)
  })

  it('treats equal start/end as 24 hours', () => {
    assert.equal(durationHours('08:00', '08:00'), 24)
  })

  it('applies holiday multiplier only to holiday hours', () => {
    const settings = { hourlyRate: 100000, holidayMultiplier: 1.5 }
    const normal = calcAmount({ startTime: '18:00', endTime: '21:00', isHoliday: false }, settings)
    const holiday = calcAmount({ startTime: '18:00', endTime: '21:00', isHoliday: true }, settings)
    assert.equal(normal.amount, 300000)
    assert.equal(holiday.amount, 450000)
    assert.equal(holiday.holidayHours, 3)
    assert.equal(normal.normalHours, 3)
  })

  it('snapshots rate so later setting changes do not rewrite history', () => {
    const snap = buildSnapshot(
      { startTime: '18:00', endTime: '20:00', isHoliday: false },
      { hourlyRate: 50000, holidayMultiplier: 1.5 },
    )
    assert.equal(snap.rateApplied, 50000)
    assert.equal(snap.amount, 100000)
  })

  it('detects overlapping ranges including overnight', () => {
    assert.equal(rangesOverlap('18:00', '21:00', '20:00', '22:00'), true)
    assert.equal(rangesOverlap('18:00', '19:00', '19:00', '20:00'), false)
    assert.equal(rangesOverlap('22:00', '02:00', '01:00', '03:00'), true)
  })

  it('formats hours and money for fa-IR', () => {
    assert.equal(formatHours(3.5), '3:30')
    assert.match(formatMoney(150000, 'تومان'), /۱۵۰٬۰۰۰|150,000/)
  })
})

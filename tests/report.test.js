import assert from 'node:assert/strict'
import test from 'node:test'
import { getOfficialHoliday, holidayCoverage } from '../src/core/holidays.js'
import { jalaliWeekday, startOfJalaliWeek } from '../src/core/jalali.js'
import { buildReportCsv, entriesInRange, resolveReportRange } from '../src/core/report.js'

test('month range covers first and last day of the Jalali month', () => {
  const range = resolveReportRange({ type: 'month', yearMonth: '1405-10' })
  assert.equal(range.from, '1405-10-01')
  assert.equal(range.to, '1405-10-30')
})

test('custom range includes both endpoints and swaps inverted dates', () => {
  const range = resolveReportRange({ type: 'custom', from: '1405-10-10', to: '1405-10-02' })
  assert.equal(range.from, '1405-10-02')
  assert.equal(range.to, '1405-10-10')
  const rows = entriesInRange(
    [
      { dateJalali: '1405-10-01' },
      { dateJalali: '1405-10-02' },
      { dateJalali: '1405-10-10' },
      { dateJalali: '1405-10-11' },
    ],
    range.from,
    range.to,
  )
  assert.deepEqual(
    rows.map((row) => row.dateJalali),
    ['1405-10-02', '1405-10-10'],
  )
})

test('Iranian week starts on Saturday', () => {
  assert.equal(jalaliWeekday('1405-10-05'), 0)
  assert.equal(startOfJalaliWeek('1405-10-06'), '1405-10-05')
})

test('CSV report has BOM, Persian headers and snapshot totals', () => {
  const csv = buildReportCsv({
    range: { label: 'دی ۱۴۰۵' },
    rows: [
      {
        dateJalali: '1405-10-06',
        startTime: '18:00',
        endTime: '21:00',
        totalHours: 3,
        dayType: 'عادی',
        rateApplied: 100000,
        multiplierApplied: 1.5,
        amount: 300000,
        note: 'تست, ویرگول',
      },
    ],
    stats: { totalHours: 3, normalHours: 3, holidayHours: 0, amount: 300000, count: 1 },
    settings: { currencyLabel: 'تومان' },
  })
  assert.equal(csv.startsWith('\uFEFF'), true)
  assert.match(csv, /تاریخ,شروع,پایان,مدت,نوع روز,نرخ,ضریب,مبلغ,یادداشت/)
  assert.match(csv, /"تست, ویرگول"/)
  assert.match(csv, /مبلغ تخمینی,300000,تومان/)
})

test('official holiday lookup covers 1405 and does not fail for unknown years', () => {
  const known = getOfficialHoliday('1405-10-02')
  assert.equal(known.covered, true)
  assert.equal(known.isOfficialHoliday, true)
  const unknown = getOfficialHoliday('1403-01-01')
  assert.equal(unknown.covered, false)
  assert.equal(unknown.isOfficialHoliday, false)
  assert.deepEqual(holidayCoverage().years, [1404, 1405, 1406])
})

import * as jalaali from 'jalaali-js'

const MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
]

export function toJalaliParts(date = new Date()) {
  const { jy, jm, jd } = jalaali.toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate())
  return { year: jy, month: jm, day: jd }
}

export function todayJalaliString(date = new Date()) {
  const { year, month, day } = toJalaliParts(date)
  return formatJalali(year, month, day)
}

export function formatJalali(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

export function parseJalali(str) {
  if (!str || typeof str !== 'string') return null
  const parts = str.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  const [year, month, day] = parts
  if (!jalaali.isValidJalaaliDate(year, month, day)) return null
  return { year, month, day }
}

/** Days since Unix epoch for a valid Jalali date. Used to compare overnight shifts across dates. */
export function jalaliToEpochDay(dateJalali) {
  const parsed = parseJalali(dateJalali)
  if (!parsed) return null
  const g = jalaali.toGregorian(parsed.year, parsed.month, parsed.day)
  return Math.floor(Date.UTC(g.gy, g.gm - 1, g.gd) / 86400000)
}

export function epochDayToJalali(epochDay) {
  if (!Number.isFinite(epochDay)) return null
  const date = new Date(epochDay * 86400000)
  const { jy, jm, jd } = jalaali.toJalaali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
  return formatJalali(jy, jm, jd)
}

export function addJalaliDays(dateJalali, delta) {
  const epoch = jalaliToEpochDay(dateJalali)
  if (epoch == null) return null
  return epochDayToJalali(epoch + Number(delta || 0))
}

/** Iranian week: 0 = Saturday … 6 = Friday. */
export function jalaliWeekday(dateJalali) {
  const parsed = parseJalali(dateJalali)
  if (!parsed) return null
  const g = jalaali.toGregorian(parsed.year, parsed.month, parsed.day)
  const jsDay = new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay()
  return (jsDay + 1) % 7
}

export function startOfJalaliWeek(dateJalali) {
  const weekday = jalaliWeekday(dateJalali)
  if (weekday == null) return null
  return addJalaliDays(dateJalali, -weekday)
}

export function endOfJalaliWeek(dateJalali) {
  const start = startOfJalaliWeek(dateJalali)
  return start ? addJalaliDays(start, 6) : null
}

export function startOfJalaliMonth(yearMonth) {
  const [year, month] = String(yearMonth).split('-').map(Number)
  if (!year || !month) return null
  return formatJalali(year, month, 1)
}

export function endOfJalaliMonth(yearMonth) {
  const [year, month] = String(yearMonth).split('-').map(Number)
  if (!year || !month) return null
  return formatJalali(year, month, daysInJalaliMonth(year, month))
}

export function compareJalali(a, b) {
  const left = jalaliToEpochDay(a)
  const right = jalaliToEpochDay(b)
  if (left == null || right == null) return 0
  return left - right
}

export const WEEKDAY_NAMES = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']

export function jalaliMonthKey(dateJalali) {
  const parsed = parseJalali(dateJalali)
  if (!parsed) return ''
  return `${parsed.year}-${pad(parsed.month)}`
}

export function currentMonthKey(date = new Date()) {
  const { year, month } = toJalaliParts(date)
  return `${year}-${pad(month)}`
}

export function monthLabel(yearMonth) {
  const [y, m] = String(yearMonth).split('-').map(Number)
  if (!y || !m) return yearMonth
  return `${MONTH_NAMES[m - 1]} ${y}`
}

export function shiftMonth(yearMonth, delta) {
  const [y, m] = String(yearMonth).split('-').map(Number)
  let year = y
  let month = m + delta
  while (month < 1) {
    month += 12
    year -= 1
  }
  while (month > 12) {
    month -= 12
    year += 1
  }
  return `${year}-${pad(month)}`
}

export function recentMonthKeys(yearMonth, count = 6) {
  const size = Math.max(1, Number(count) || 6)
  const keys = []
  for (let i = size - 1; i >= 0; i -= 1) {
    keys.push(shiftMonth(yearMonth, -i))
  }
  return keys
}

export function displayJalali(dateJalali) {
  const parsed = parseJalali(dateJalali)
  if (!parsed) return dateJalali
  return `${parsed.day} ${MONTH_NAMES[parsed.month - 1]} ${parsed.year}`
}

export function daysInJalaliMonth(year, month) {
  return jalaali.jalaaliMonthLength(year, month)
}

function pad(n) {
  return String(n).padStart(2, '0')
}

export { MONTH_NAMES }

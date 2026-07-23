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

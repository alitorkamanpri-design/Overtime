import { parseJalali } from './jalali.js'
import { HOLIDAY_META, OFFICIAL_HOLIDAYS } from './holidays-data.js'

export function holidayCoverage() {
  return { ...HOLIDAY_META, years: [...HOLIDAY_META.years] }
}

export function hasHolidayYear(year) {
  return Boolean(OFFICIAL_HOLIDAYS[Number(year)])
}

export function getOfficialHoliday(dateJalali) {
  const parsed = parseJalali(dateJalali)
  if (!parsed) return null
  const yearMap = OFFICIAL_HOLIDAYS[parsed.year]
  if (!yearMap) {
    return { covered: false, isOfficialHoliday: false, title: null, year: parsed.year }
  }
  const title = yearMap[dateJalali] || null
  return {
    covered: true,
    isOfficialHoliday: Boolean(title),
    title,
    year: parsed.year,
  }
}

export function listOfficialHolidays(year) {
  const yearMap = OFFICIAL_HOLIDAYS[Number(year)]
  if (!yearMap) return []
  return Object.entries(yearMap).map(([dateJalali, title]) => ({ dateJalali, title }))
}

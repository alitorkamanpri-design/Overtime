import { buildMonthKpis } from './calc.js'
import {
  compareJalali,
  displayJalali,
  endOfJalaliMonth,
  endOfJalaliWeek,
  monthLabel,
  parseJalali,
  startOfJalaliMonth,
  startOfJalaliWeek,
  todayJalaliString,
} from './jalali.js'

export const REPORT_TYPES = ['day', 'week', 'month', 'year', 'custom']

export function resolveReportRange({ type = 'month', date, yearMonth, year, from, to } = {}) {
  const anchor = parseJalali(date) ? date : todayJalaliString()

  if (type === 'day') {
    if (!parseJalali(anchor)) return null
    return { type, from: anchor, to: anchor, label: displayJalali(anchor) }
  }

  if (type === 'week') {
    const start = startOfJalaliWeek(anchor)
    const end = endOfJalaliWeek(anchor)
    if (!start || !end) return null
    return { type, from: start, to: end, label: `${displayJalali(start)} تا ${displayJalali(end)}` }
  }

  if (type === 'month') {
    const key = yearMonth || anchor.slice(0, 7)
    const start = startOfJalaliMonth(key)
    const end = endOfJalaliMonth(key)
    if (!start || !end) return null
    return { type, from: start, to: end, yearMonth: key, label: monthLabel(key) }
  }

  if (type === 'year') {
    const y = Number(year) || Number(String(yearMonth || anchor).slice(0, 4))
    if (!y) return null
    return {
      type,
      from: `${y}-01-01`,
      to: endOfJalaliMonth(`${y}-12`),
      year: y,
      label: `سال ${y}`,
    }
  }

  if (type === 'custom') {
    if (!parseJalali(from) || !parseJalali(to)) return null
    const start = compareJalali(from, to) <= 0 ? from : to
    const end = compareJalali(from, to) <= 0 ? to : from
    return { type, from: start, to: end, label: `${displayJalali(start)} تا ${displayJalali(end)}` }
  }

  return null
}

export function entriesInRange(entries, from, to) {
  return (entries || []).filter((entry) => {
    if (!parseJalali(entry?.dateJalali)) return false
    return compareJalali(entry.dateJalali, from) >= 0 && compareJalali(entry.dateJalali, to) <= 0
  })
}

export function buildReportRows(entries, settings) {
  return (entries || []).map((entry) => {
    const resolved = {
      ...entry,
    }
    return {
      id: entry.id,
      dateJalali: entry.dateJalali,
      dateLabel: displayJalali(entry.dateJalali),
      startTime: entry.startTime,
      endTime: entry.endTime,
      totalHours: Number(entry.totalHours) || 0,
      isHoliday: Boolean(entry.isHoliday),
      dayType: entry.isHoliday ? 'تعطیل' : 'عادی',
      rateApplied: Number(entry.rateApplied) || 0,
      multiplierApplied: Number(entry.multiplierApplied) || 1,
      amount: Number(entry.amount) || 0,
      note: entry.note || '',
      currencyLabel: settings.currencyLabel || 'تومان',
      resolved,
    }
  })
}

export function summarizeReport(entries, settings) {
  return buildMonthKpis(entries, settings)
}

function csvCell(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

export function buildReportCsv({ range, rows, stats, settings }) {
  const header = ['تاریخ', 'شروع', 'پایان', 'مدت', 'نوع روز', 'نرخ', 'ضریب', 'مبلغ', 'یادداشت']
  const lines = [header.join(',')]
  rows.forEach((row) => {
    lines.push(
      [
        row.dateJalali,
        row.startTime,
        row.endTime,
        row.totalHours,
        row.dayType,
        row.rateApplied,
        row.multiplierApplied,
        row.amount,
        csvCell(row.note),
      ].join(','),
    )
  })
  lines.push('')
  lines.push(['بازه', range.label].map(csvCell).join(','))
  lines.push(['جمع ساعات', stats.totalHours].join(','))
  lines.push(['ساعات عادی', stats.normalHours].join(','))
  lines.push(['ساعات تعطیل', stats.holidayHours].join(','))
  lines.push(['مبلغ تخمینی', stats.amount, settings.currencyLabel || 'تومان'].join(','))
  lines.push(['تعداد رکورد', stats.count].join(','))
  return `\uFEFF${lines.join('\n')}`
}

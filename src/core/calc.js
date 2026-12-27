/**
 * Pure overtime calculation engine.
 * Overnight shifts are allowed when end <= start (end belongs to the next day).
 * Equal start and end is a full 24h only after explicit user confirmation in the form.
 *
 * Rounding (current product rule, unchanged until a later decision):
 * - duration and amount are rounded to 2 decimal places at calculation time;
 * - on-screen money is rounded to the nearest whole toman in formatMoney.
 */

export function parseTimeToMinutes(time) {
  if (!time || typeof time !== 'string') return null
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

export function durationHours(startTime, endTime) {
  const start = parseTimeToMinutes(startTime)
  const end = parseTimeToMinutes(endTime)
  if (start == null || end == null) return 0
  let diff = end - start
  if (diff <= 0) diff += 24 * 60
  return Math.round((diff / 60) * 100) / 100
}

export function splitHours(entry) {
  const hours = durationHours(entry.startTime, entry.endTime)
  if (entry.isHoliday) {
    return { normalHours: 0, holidayHours: hours, totalHours: hours }
  }
  return { normalHours: hours, holidayHours: 0, totalHours: hours }
}

export function calcAmount(entry, settings) {
  const rate = Number(settings.hourlyRate) || 0
  const multiplier = Number(settings.holidayMultiplier) || 1
  const { normalHours, holidayHours, totalHours } = splitHours(entry)
  const amount =
    Math.round((normalHours * rate + holidayHours * rate * multiplier) * 100) / 100
  return {
    normalHours,
    holidayHours,
    totalHours,
    amount,
    rate,
    multiplier,
    rateApplied: rate,
    multiplierApplied: multiplier,
  }
}

export function buildSnapshot(entry, settings) {
  const calc = calcAmount(entry, settings)
  return {
    rateApplied: calc.rateApplied,
    multiplierApplied: calc.multiplierApplied,
    normalHours: calc.normalHours,
    holidayHours: calc.holidayHours,
    amount: calc.amount,
    totalHours: calc.totalHours,
  }
}

export function hasSnapshot(entry) {
  return entry && entry.amount != null && entry.rateApplied != null
}

export function resolveEntryAmounts(entry, settings) {
  if (hasSnapshot(entry)) {
    return {
      normalHours: Number(entry.normalHours) || 0,
      holidayHours: Number(entry.holidayHours) || 0,
      totalHours: Number(entry.totalHours) || Number(entry.normalHours || 0) + Number(entry.holidayHours || 0),
      amount: Number(entry.amount) || 0,
      rateApplied: Number(entry.rateApplied) || 0,
      multiplierApplied: Number(entry.multiplierApplied) || 1,
    }
  }
  return calcAmount(entry, settings)
}

export function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function summarizeEntries(entries, settings) {
  return entries.reduce(
    (acc, entry) => {
      const row = resolveEntryAmounts(entry, settings)
      acc.normalHours += row.normalHours
      acc.holidayHours += row.holidayHours
      acc.totalHours += row.totalHours
      acc.amount += row.amount
      return acc
    },
    { normalHours: 0, holidayHours: 0, totalHours: 0, amount: 0 },
  )
}

export function uniqueWorkDays(entries) {
  const days = new Set()
  ;(entries || []).forEach((entry) => {
    if (entry?.dateJalali) days.add(entry.dateJalali)
  })
  return days.size
}

export function averageHoursPerWorkDay(totalHours, workDays) {
  const days = Number(workDays) || 0
  if (days <= 0) return 0
  return round2((Number(totalHours) || 0) / days)
}

export function buildMonthKpis(entries, settings) {
  const list = Array.isArray(entries) ? entries : []
  const summary = summarizeEntries(list, settings)
  const workDays = uniqueWorkDays(list)
  const totalHours = round2(summary.totalHours)
  return {
    normalHours: round2(summary.normalHours),
    holidayHours: round2(summary.holidayHours),
    totalHours,
    amount: round2(summary.amount),
    count: list.length,
    workDays,
    averageHours: averageHoursPerWorkDay(totalHours, workDays),
  }
}

/**
 * Compare current month KPIs with a reference month.
 * Percent is omitted when the reference amount is 0 so a zero baseline cannot invent a ratio.
 */
export function compareMonthKpis(current, previous) {
  const currentStats = current || {}
  const previousStats = previous || {}
  const previousHasData = (Number(previousStats.count) || 0) > 0 || (Number(previousStats.workDays) || 0) > 0

  if (!previousHasData) {
    return {
      available: false,
      reason: 'no-previous-data',
      amountDelta: null,
      amountPercent: null,
      hoursDelta: null,
      amountDirection: 'none',
      hoursDirection: 'none',
    }
  }

  const amountDelta = round2((Number(currentStats.amount) || 0) - (Number(previousStats.amount) || 0))
  const hoursDelta = round2((Number(currentStats.totalHours) || 0) - (Number(previousStats.totalHours) || 0))
  const previousAmount = Number(previousStats.amount) || 0
  const amountPercent = previousAmount === 0 ? null : Math.round((amountDelta / previousAmount) * 1000) / 10

  return {
    available: true,
    reason: previousAmount === 0 ? 'previous-amount-zero' : null,
    amountDelta,
    amountPercent,
    hoursDelta,
    amountDirection: amountDelta > 0 ? 'up' : amountDelta < 0 ? 'down' : 'same',
    hoursDirection: hoursDelta > 0 ? 'up' : hoursDelta < 0 ? 'down' : 'same',
  }
}

/**
 * Continuous minute range from a Jalali epoch day.
 * end <= start means the end is on the next calendar day (including a confirmed 24h span).
 */
export function absoluteMinuteRange(epochDay, startTime, endTime) {
  const start = parseTimeToMinutes(startTime)
  const end = parseTimeToMinutes(endTime)
  if (start == null || end == null || !Number.isFinite(epochDay)) return null
  const startAbs = epochDay * 1440 + start
  let endAbs = epochDay * 1440 + end
  if (end <= start) endAbs += 1440
  return [startAbs, endAbs]
}

/** Touching endpoints (one shift ends when the next starts) are not an overlap. */
export function intervalsOverlap(a, b) {
  if (!a || !b) return false
  return a[0] < b[1] && b[0] < a[1]
}

/** Same-day clock comparison only. Cross-date checks must use absoluteMinuteRange. */
export function toIntervals(startTime, endTime) {
  const start = parseTimeToMinutes(startTime)
  const end = parseTimeToMinutes(endTime)
  if (start == null || end == null) return []
  if (end > start) return [[start, end]]
  if (end === start) return [[start, start + 24 * 60]]
  return [
    [start, 24 * 60],
    [0, end],
  ]
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const a = toIntervals(aStart, aEnd)
  const b = toIntervals(bStart, bEnd)
  return a.some(([as, ae]) => b.some(([bs, be]) => as < be && bs < ae))
}

export function formatHours(value) {
  const n = Number(value) || 0
  const whole = Math.floor(n)
  const minutes = Math.round((n - whole) * 60)
  if (minutes === 0) return `${whole}`
  return `${whole}:${String(minutes).padStart(2, '0')}`
}

export function formatHoursDelta(value) {
  const n = Number(value) || 0
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}${formatHours(Math.abs(n))}`
}

export function formatMoney(value, currencyLabel = 'تومان') {
  const n = Math.round(Number(value) || 0)
  return `${n.toLocaleString('fa-IR')} ${currencyLabel}`
}

export function formatMoneyDelta(value, currencyLabel = 'تومان') {
  const n = Math.round(Number(value) || 0)
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}${formatMoney(Math.abs(n), currencyLabel)}`
}

export function formatPercentDelta(value) {
  if (value == null || !Number.isFinite(Number(value))) return null
  const n = Number(value)
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}${Math.abs(n).toLocaleString('fa-IR')}٪`
}

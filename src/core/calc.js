/**
 * Pure overtime calculation engine.
 * Overnight shifts are allowed when end <= start.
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

/** Normalize intervals to minute ranges; overnight expands past midnight. */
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

export function formatMoney(value, currencyLabel = 'تومان') {
  const n = Math.round(Number(value) || 0)
  return `${n.toLocaleString('fa-IR')} ${currencyLabel}`
}

import { KEYS, readJson, readRaw, writeJson, writeRaw, clearAppStorage } from '../core/storage.js'
import { jalaliMonthKey, jalaliToEpochDay, monthLabel, parseJalali, recentMonthKeys, shiftMonth } from '../core/jalali.js'
import {
  absoluteMinuteRange,
  buildMonthKpis,
  buildSnapshot,
  calcAmount,
  compareMonthKpis,
  hasSnapshot,
  intervalsOverlap,
  parseTimeToMinutes,
  resolveEntryAmounts,
} from '../core/calc.js'
import { getOfficialHoliday, holidayCoverage } from '../core/holidays.js'
import { buildReportCsv, buildReportRows, entriesInRange, resolveReportRange } from '../core/report.js'
import { applyTheme } from '../core/theme.js'

const SCHEMA_VERSION = 2

const DEFAULT_SETTINGS = {
  displayName: '',
  hourlyRate: 0,
  holidayMultiplier: 1.5,
  theme: 'system',
  timeStepMinutes: 15,
  currencyLabel: 'تومان',
  suggestHolidays: true,
}

const DEFAULT_META = {
  seeded: true,
  version: SCHEMA_VERSION,
  onboardingDone: false,
  onboardingSkippedAt: null,
  seededAt: null,
}

const listeners = new Set()
let ready = false

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function delay(ms = 120) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function notify() {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch (err) {
      console.error(err)
    }
  })
}

async function fetchSeed(name, fallback) {
  try {
    const base = import.meta.env.BASE_URL || '/'
    const res = await fetch(`${base}data/${name}.json`, { cache: 'no-store' })
    if (!res.ok) return structuredClone(fallback)
    return await res.json()
  } catch {
    return structuredClone(fallback)
  }
}

function ensureSettingsShape(raw) {
  return { ...DEFAULT_SETTINGS, ...(raw || {}) }
}

function ensureMeta(raw) {
  return { ...DEFAULT_META, ...(raw || {}) }
}

function getMeta() {
  return ensureMeta(readJson(KEYS.meta, DEFAULT_META))
}

function setMeta(patch) {
  const next = ensureMeta({ ...getMeta(), ...patch })
  writeJson(KEYS.meta, next)
  return next
}

function withSnapshot(payload, settings) {
  const snap = buildSnapshot(payload, settings)
  return {
    dateJalali: payload.dateJalali,
    startTime: payload.startTime,
    endTime: payload.endTime,
    isHoliday: Boolean(payload.isHoliday),
    note: (payload.note || '').trim(),
    ...snap,
  }
}

const THEMES = new Set(['system', 'light', 'dark'])

function backupError(message) {
  return new Error(message)
}

function requireFinite(value, message) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) throw backupError(message)
  return n
}

function assertUniqueId(id, seen, message) {
  if (typeof id !== 'string' || !id.trim()) throw backupError(message)
  if (seen.has(id)) throw backupError('شناسه تکراری در فایل پشتیبان')
  seen.add(id)
}

/**
 * Validate a backup fully in memory. Throws before any storage write.
 * Unknown fields on records are kept. schemaVersion newer than this app is rejected.
 */
export function validateBackupPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.app !== 'overtime-pwa') {
    throw backupError('فایل پشتیبان نامعتبر است')
  }
  const schemaVersion = data.schemaVersion == null ? 1 : Number(data.schemaVersion)
  if (!Number.isInteger(schemaVersion) || schemaVersion < 1 || schemaVersion > SCHEMA_VERSION) {
    throw backupError('نسخه فایل پشتیبان پشتیبانی نمی‌شود')
  }
  if (data.exportedAt != null && typeof data.exportedAt !== 'string') {
    throw backupError('فایل پشتیبان نامعتبر است')
  }
  if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
    throw backupError('فایل پشتیبان نامعتبر است')
  }

  const settings = { ...data.settings }
  if (settings.hourlyRate != null) {
    const rate = requireFinite(settings.hourlyRate, 'نرخ ساعتی در فایل پشتیبان نامعتبر است')
    if (rate < 0) throw backupError('نرخ ساعتی در فایل پشتیبان نامعتبر است')
    settings.hourlyRate = rate
  }
  if (settings.holidayMultiplier != null) {
    const multiplier = requireFinite(settings.holidayMultiplier, 'ضریب تعطیل در فایل پشتیبان نامعتبر است')
    if (multiplier <= 0) throw backupError('ضریب تعطیل در فایل پشتیبان نامعتبر است')
    settings.holidayMultiplier = multiplier
  }
  if (settings.theme != null && !THEMES.has(settings.theme)) settings.theme = 'system'
  if (settings.displayName != null) settings.displayName = String(settings.displayName)
  if (settings.suggestHolidays != null) settings.suggestHolidays = Boolean(settings.suggestHolidays)
  if (settings.currencyLabel != null && typeof settings.currencyLabel !== 'string') {
    throw backupError('فایل پشتیبان نامعتبر است')
  }

  if (!Array.isArray(data.overtimes) || !Array.isArray(data.reminders)) {
    throw backupError('فایل پشتیبان نامعتبر است')
  }
  if (data.shiftTemplates != null && !Array.isArray(data.shiftTemplates)) {
    throw backupError('فایل پشتیبان نامعتبر است')
  }

  const overtimeIds = new Set()
  const overtimes = data.overtimes.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw backupError('رکورد اضافه‌کاری ناقص است')
    }
    assertUniqueId(entry.id, overtimeIds, 'رکورد اضافه‌کاری شناسه ندارد')
    if (!parseJalali(entry.dateJalali)) throw backupError(`تاریخ رکورد ${entry.id} نامعتبر است`)
    if (parseTimeToMinutes(entry.startTime) == null || parseTimeToMinutes(entry.endTime) == null) {
      throw backupError(`ساعت رکورد ${entry.id} نامعتبر است`)
    }
    if (entry.note != null && typeof entry.note !== 'string') {
      throw backupError(`یادداشت رکورد ${entry.id} نامعتبر است`)
    }
    for (const key of ['amount', 'rateApplied', 'normalHours', 'holidayHours', 'totalHours']) {
      if (entry[key] != null) requireFinite(entry[key], `عدد رکورد ${entry.id} نامعتبر است`)
    }
    if (entry.amount != null && Number(entry.amount) < 0) {
      throw backupError(`مبلغ رکورد ${entry.id} نامعتبر است`)
    }
    if (entry.rateApplied != null && Number(entry.rateApplied) < 0) {
      throw backupError(`نرخ رکورد ${entry.id} نامعتبر است`)
    }
    if (entry.multiplierApplied != null && requireFinite(entry.multiplierApplied, `ضریب رکورد ${entry.id} نامعتبر است`) <= 0) {
      throw backupError(`ضریب رکورد ${entry.id} نامعتبر است`)
    }
    return {
      ...entry,
      isHoliday: Boolean(entry.isHoliday),
      note: entry.note == null ? '' : entry.note,
    }
  })

  const reminderIds = new Set()
  const reminders = data.reminders.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw backupError('یادداشت ناقص است')
    }
    assertUniqueId(item.id, reminderIds, 'یادداشت شناسه ندارد')
    if (item.text != null && typeof item.text !== 'string') throw backupError(`متن یادداشت ${item.id} نامعتبر است`)
    if (item.done != null && typeof item.done !== 'boolean') throw backupError(`وضعیت یادداشت ${item.id} نامعتبر است`)
    if (item.hasCheckbox != null && typeof item.hasCheckbox !== 'boolean') {
      throw backupError(`وضعیت یادداشت ${item.id} نامعتبر است`)
    }
    return {
      ...item,
      text: item.text == null ? '' : item.text,
      hasCheckbox: Boolean(item.hasCheckbox),
      done: Boolean(item.done),
      archivedAt: item.archivedAt || null,
    }
  })

  const templateIds = new Set()
  const shiftTemplates = (data.shiftTemplates || []).map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw backupError('قالب شیفت ناقص است')
    }
    assertUniqueId(item.id, templateIds, 'قالب شیفت شناسه ندارد')
    if (typeof item.name !== 'string' || !item.name.trim()) throw backupError('نام قالب شیفت نامعتبر است')
    if (parseTimeToMinutes(item.startTime) == null || parseTimeToMinutes(item.endTime) == null) {
      throw backupError(`ساعت قالب ${item.id} نامعتبر است`)
    }
    return { ...item }
  })

  const meta = data.meta == null ? {} : data.meta
  if (typeof meta !== 'object' || Array.isArray(meta)) throw backupError('فایل پشتیبان نامعتبر است')

  return { schemaVersion, settings, overtimes, reminders, shiftTemplates, meta: { ...meta } }
}

function snapshotStorage() {
  return Object.fromEntries(Object.values(KEYS).map((key) => [key, readRaw(key)]))
}

function restoreStorage(snapshot) {
  Object.entries(snapshot).forEach(([key, value]) => writeRaw(key, value))
}

function migrateOvertimesIfNeeded() {
  const meta = getMeta()
  const settings = ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS))
  const all = readJson(KEYS.overtimes, [])
  if (!Array.isArray(all)) {
    writeJson(KEYS.overtimes, [])
    return
  }
  let changed = false
  const migrated = all.map((entry) => {
    if (hasSnapshot(entry)) return entry
    changed = true
    const snap = buildSnapshot(entry, settings)
    return { ...entry, ...snap }
  })
  if (changed) writeJson(KEYS.overtimes, migrated)
  migrateRemindersIfNeeded()
  if (meta.version < SCHEMA_VERSION) {
    setMeta({ version: SCHEMA_VERSION })
  }
}

function migrateRemindersIfNeeded() {
  const all = readJson(KEYS.reminders, [])
  if (!Array.isArray(all)) {
    writeJson(KEYS.reminders, [])
    return
  }
  let changed = false
  const migrated = all.map((item) => {
    const next = {
      ...item,
      hasCheckbox: Boolean(item.hasCheckbox),
      done: Boolean(item.done),
      archivedAt: item.archivedAt || null,
      updatedAt: item.updatedAt || item.createdAt || null,
    }
    if (
      next.hasCheckbox !== item.hasCheckbox ||
      next.done !== item.done ||
      next.archivedAt !== (item.archivedAt || null) ||
      next.updatedAt !== (item.updatedAt || item.createdAt || null)
    ) {
      changed = true
    }
    return next
  })
  if (changed) writeJson(KEYS.reminders, migrated)
}

export const api = {
  async init() {
    if (ready) return getSnapshot()

    const meta = readJson(KEYS.meta, null)
    if (!meta?.seeded) {
      const [settingsSeed, overtimesSeed, remindersSeed] = await Promise.all([
        fetchSeed('settings', DEFAULT_SETTINGS),
        fetchSeed('overtimes', []),
        fetchSeed('reminders', []),
      ])
      writeJson(KEYS.settings, ensureSettingsShape(settingsSeed))
      writeJson(KEYS.overtimes, Array.isArray(overtimesSeed) ? overtimesSeed : [])
      writeJson(KEYS.reminders, Array.isArray(remindersSeed) ? remindersSeed : [])
      writeJson(KEYS.meta, {
        ...DEFAULT_META,
        seeded: true,
        version: SCHEMA_VERSION,
        seededAt: new Date().toISOString(),
        onboardingDone: false,
      })
    } else {
      writeJson(KEYS.settings, ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS)))
      if (!Array.isArray(readJson(KEYS.overtimes, []))) writeJson(KEYS.overtimes, [])
      if (!Array.isArray(readJson(KEYS.reminders, []))) writeJson(KEYS.reminders, [])
      if (!Array.isArray(readJson(KEYS.shiftTemplates, []))) writeJson(KEYS.shiftTemplates, [])
      setMeta({ ...ensureMeta(meta), seeded: true })
      migrateOvertimesIfNeeded()
    }

    applyTheme(api.getSettings().theme)
    ready = true
    await delay(80)
    return getSnapshot()
  },

  getMeta,
  needsOnboarding() {
    const meta = getMeta()
    const settings = api.getSettings()
    return !meta.onboardingDone && !(Number(settings.hourlyRate) > 0)
  },

  async completeOnboarding({ displayName, hourlyRate, holidayMultiplier }, { skipped = false } = {}) {
    await delay()
    const patch = {}
    if (displayName != null) patch.displayName = String(displayName).trim()
    if (hourlyRate != null) patch.hourlyRate = Number(hourlyRate) || 0
    if (holidayMultiplier != null) patch.holidayMultiplier = Number(holidayMultiplier) || 1.5
    const next = ensureSettingsShape({ ...api.getSettings(), ...patch, updatedAt: new Date().toISOString() })
    writeJson(KEYS.settings, next)
    setMeta({
      onboardingDone: true,
      onboardingSkippedAt: skipped ? new Date().toISOString() : null,
    })
    notify()
    return next
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getSettings() {
    return ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS))
  },

  async updateSettings(patch) {
    await delay()
    const next = ensureSettingsShape({ ...api.getSettings(), ...patch, updatedAt: new Date().toISOString() })
    writeJson(KEYS.settings, next)
    if (patch.theme != null) applyTheme(next.theme)
    if (Number(next.hourlyRate) > 0) setMeta({ onboardingDone: true })
    notify()
    return next
  },

  listOvertimes({ yearMonth } = {}) {
    const all = readJson(KEYS.overtimes, [])
    const list = Array.isArray(all) ? all : []
    const filtered = yearMonth
      ? list.filter((item) => jalaliMonthKey(item.dateJalali) === yearMonth)
      : list
    return filtered
      .slice()
      .sort(
        (a, b) =>
          String(b.dateJalali).localeCompare(String(a.dateJalali)) ||
          String(b.startTime).localeCompare(String(a.startTime)),
      )
  },

  getOvertime(id) {
    return api.listOvertimes().find((item) => item.id === id) || null
  },

  findOverlaps({ dateJalali, startTime, endTime, excludeId }) {
    const candidate = absoluteMinuteRange(jalaliToEpochDay(dateJalali), startTime, endTime)
    if (!candidate) return []
    return api.listOvertimes().filter((item) => {
      if (item.id === excludeId) return false
      const other = absoluteMinuteRange(jalaliToEpochDay(item.dateJalali), item.startTime, item.endTime)
      return intervalsOverlap(candidate, other)
    })
  },

  async createOvertime(payload) {
    await delay()
    const settings = api.getSettings()
    const now = new Date().toISOString()
    const entry = {
      id: uid('ot'),
      ...withSnapshot(payload, settings),
      createdAt: now,
      updatedAt: now,
    }
    const all = readJson(KEYS.overtimes, [])
    all.push(entry)
    writeJson(KEYS.overtimes, all)
    notify()
    return entry
  },

  async updateOvertime(id, payload) {
    await delay()
    const settings = api.getSettings()
    const all = readJson(KEYS.overtimes, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('رکورد پیدا نشد')
    all[idx] = {
      ...all[idx],
      ...withSnapshot(payload, settings),
      updatedAt: new Date().toISOString(),
    }
    writeJson(KEYS.overtimes, all)
    notify()
    return all[idx]
  },

  async deleteOvertime(id) {
    await delay()
    const all = readJson(KEYS.overtimes, [])
    writeJson(
      KEYS.overtimes,
      all.filter((item) => item.id !== id),
    )
    notify()
    return true
  },

  monthStats(yearMonth) {
    const settings = api.getSettings()
    const entries = api.listOvertimes({ yearMonth })
    return {
      ...buildMonthKpis(entries, settings),
      yearMonth,
      currencyLabel: settings.currencyLabel,
    }
  },

  dashboardStats(yearMonth, { trendMonths = 6 } = {}) {
    const current = api.monthStats(yearMonth)
    const previousKey = shiftMonth(yearMonth, -1)
    const previous = api.monthStats(previousKey)
    const comparison = compareMonthKpis(current, previous)
    const trend = recentMonthKeys(yearMonth, trendMonths).map((key) => {
      const stats = api.monthStats(key)
      return {
        yearMonth: key,
        label: monthLabel(key),
        amount: stats.amount,
        totalHours: stats.totalHours,
        count: stats.count,
        workDays: stats.workDays,
      }
    })
    return {
      current,
      previous,
      previousKey,
      previousLabel: monthLabel(previousKey),
      comparison,
      trend,
      trendHasData: trend.some((point) => point.count > 0),
    }
  },

  enrich(entry) {
    const resolved = resolveEntryAmounts(entry, api.getSettings())
    return { ...entry, ...resolved, totalHours: resolved.totalHours }
  },

  listReminders({ query = '', filter = 'active', sort = 'newest' } = {}) {
    const all = readJson(KEYS.reminders, [])
    const needle = String(query || '').trim()
    let list = (Array.isArray(all) ? all : []).map((item) => ({
      ...item,
      archivedAt: item.archivedAt || null,
    }))

    if (filter === 'archived') list = list.filter((item) => item.archivedAt)
    else list = list.filter((item) => !item.archivedAt)

    if (filter === 'open') list = list.filter((item) => item.hasCheckbox && !item.done)
    if (filter === 'done') list = list.filter((item) => item.hasCheckbox && item.done)
    if (filter === 'plain') list = list.filter((item) => !item.hasCheckbox)

    if (needle) list = list.filter((item) => String(item.text || '').includes(needle))

    list.sort((a, b) => {
      if (sort === 'oldest') return String(a.createdAt).localeCompare(String(b.createdAt))
      if (sort === 'status') {
        const rank = (item) => (!item.hasCheckbox ? 2 : item.done ? 1 : 0)
        return rank(a) - rank(b) || String(b.createdAt).localeCompare(String(a.createdAt))
      }
      return String(b.createdAt).localeCompare(String(a.createdAt))
    })
    return list
  },

  async createReminder({ text, hasCheckbox }) {
    await delay()
    const now = new Date().toISOString()
    const item = {
      id: uid('rm'),
      text: (text || '').trim(),
      hasCheckbox: Boolean(hasCheckbox),
      done: false,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    if (!item.text) throw new Error('متن یادداشت خالی است')
    const all = readJson(KEYS.reminders, [])
    all.unshift(item)
    writeJson(KEYS.reminders, all)
    notify()
    return item
  },

  async updateReminder(id, patch) {
    await delay()
    const all = readJson(KEYS.reminders, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('یادداشت پیدا نشد')
    all[idx] = {
      ...all[idx],
      ...patch,
      text: patch.text != null ? String(patch.text).trim() : all[idx].text,
      updatedAt: new Date().toISOString(),
    }
    writeJson(KEYS.reminders, all)
    notify()
    return all[idx]
  },

  async toggleReminder(id, done) {
    await delay(80)
    const all = readJson(KEYS.reminders, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('یادداشت پیدا نشد')
    if (!all[idx].hasCheckbox) throw new Error('این یادداشت چک‌باکس ندارد')
    all[idx] = { ...all[idx], done: done ?? !all[idx].done, updatedAt: new Date().toISOString() }
    writeJson(KEYS.reminders, all)
    notify()
    return all[idx]
  },

  async archiveReminder(id, archived = true) {
    await delay(80)
    const all = readJson(KEYS.reminders, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('یادداشت پیدا نشد')
    all[idx] = {
      ...all[idx],
      archivedAt: archived ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    }
    writeJson(KEYS.reminders, all)
    notify()
    return all[idx]
  },

  async archiveDoneReminders() {
    await delay()
    const all = readJson(KEYS.reminders, [])
    const now = new Date().toISOString()
    const next = all.map((item) =>
      item.hasCheckbox && item.done && !item.archivedAt ? { ...item, archivedAt: now, updatedAt: now } : item,
    )
    writeJson(KEYS.reminders, next)
    notify()
    return next.filter((item) => item.archivedAt === now).length
  },

  async deleteReminder(id) {
    await delay()
    const all = readJson(KEYS.reminders, [])
    writeJson(
      KEYS.reminders,
      all.filter((item) => item.id !== id),
    )
    notify()
    return true
  },

  holidayInfo(dateJalali) {
    return getOfficialHoliday(dateJalali)
  },

  holidayCoverage,

  listOvertimesInRange(from, to) {
    return entriesInRange(api.listOvertimes(), from, to).sort(
      (a, b) =>
        String(a.dateJalali).localeCompare(String(b.dateJalali)) ||
        String(a.startTime).localeCompare(String(b.startTime)),
    )
  },

  rangeStats(from, to) {
    const settings = api.getSettings()
    const entries = api.listOvertimesInRange(from, to)
    return {
      ...buildMonthKpis(entries, settings),
      from,
      to,
      currencyLabel: settings.currencyLabel,
    }
  },

  buildReport(query = {}) {
    const range = resolveReportRange(query)
    if (!range) throw new Error('بازه گزارش نامعتبر است')
    const settings = api.getSettings()
    const entries = api.listOvertimesInRange(range.from, range.to).map((entry) => api.enrich(entry))
    const stats = api.rangeStats(range.from, range.to)
    return {
      range,
      settings: {
        displayName: settings.displayName,
        hourlyRate: settings.hourlyRate,
        holidayMultiplier: settings.holidayMultiplier,
        currencyLabel: settings.currencyLabel,
      },
      generatedAt: new Date().toISOString(),
      stats,
      entries,
      rows: buildReportRows(entries, settings),
    }
  },

  async exportReport(query = {}, format = 'json') {
    await delay(100)
    const report = api.buildReport(query)
    const stamp = `${report.range.from}_${report.range.to}`
    if (format === 'csv') {
      const csv = buildReportCsv({
        range: report.range,
        rows: report.rows,
        stats: report.stats,
        settings: report.settings,
      })
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      return { blob, filename: `overtime-${stamp}.csv`, mime: 'text/csv' }
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    return { blob, filename: `overtime-${stamp}.json`, mime: 'application/json' }
  },

  async exportMonth(yearMonth, format = 'json') {
    return api.exportReport({ type: 'month', yearMonth }, format)
  },

  listShiftTemplates() {
    const all = readJson(KEYS.shiftTemplates, [])
    return (Array.isArray(all) ? all : [])
      .slice()
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'fa'))
  },

  async createShiftTemplate({ name, startTime, endTime }) {
    await delay()
    const item = {
      id: uid('sh'),
      name: String(name || '').trim(),
      startTime,
      endTime,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    if (!item.name) throw new Error('نام قالب شیفت را بنویسید')
    if (parseTimeToMinutes(item.startTime) == null || parseTimeToMinutes(item.endTime) == null) {
      throw new Error('ساعت قالب شیفت نامعتبر است')
    }
    const all = readJson(KEYS.shiftTemplates, [])
    all.push(item)
    writeJson(KEYS.shiftTemplates, all)
    notify()
    return item
  },

  async updateShiftTemplate(id, patch) {
    await delay()
    const all = readJson(KEYS.shiftTemplates, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('قالب شیفت پیدا نشد')
    const next = {
      ...all[idx],
      ...patch,
      name: patch.name != null ? String(patch.name).trim() : all[idx].name,
      updatedAt: new Date().toISOString(),
    }
    if (!next.name) throw new Error('نام قالب شیفت را بنویسید')
    if (parseTimeToMinutes(next.startTime) == null || parseTimeToMinutes(next.endTime) == null) {
      throw new Error('ساعت قالب شیفت نامعتبر است')
    }
    all[idx] = next
    writeJson(KEYS.shiftTemplates, all)
    notify()
    return next
  },

  async deleteShiftTemplate(id) {
    await delay()
    const all = readJson(KEYS.shiftTemplates, [])
    writeJson(
      KEYS.shiftTemplates,
      all.filter((item) => item.id !== id),
    )
    notify()
    return true
  },

  async exportBackup() {
    await delay(100)
    const payload = {
      app: 'overtime-pwa',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      settings: api.getSettings(),
      overtimes: readJson(KEYS.overtimes, []),
      reminders: readJson(KEYS.reminders, []),
      shiftTemplates: readJson(KEYS.shiftTemplates, []),
      meta: getMeta(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    return { blob, filename: `overtime-backup-${Date.now()}.json`, mime: 'application/json' }
  },

  async restoreBackup(data) {
    await delay()
    const next = validateBackupPayload(data)
    const previous = snapshotStorage()
    try {
      writeJson(KEYS.settings, ensureSettingsShape(next.settings))
      writeJson(KEYS.overtimes, next.overtimes)
      writeJson(KEYS.reminders, next.reminders)
      writeJson(KEYS.shiftTemplates, next.shiftTemplates)
      writeJson(
        KEYS.meta,
        ensureMeta({
          ...next.meta,
          seeded: true,
          version: next.schemaVersion,
          restoredAt: new Date().toISOString(),
        }),
      )
      migrateOvertimesIfNeeded()
    } catch (err) {
      restoreStorage(previous)
      throw err instanceof Error ? err : backupError('بازیابی انجام نشد')
    }
    applyTheme(api.getSettings().theme)
    notify()
    return true
  },

  async resetAll() {
    await delay()
    clearAppStorage()
    ready = false
    await api.init()
    notify()
    return true
  },
}

function getSnapshot() {
  return {
    settings: api.getSettings(),
    overtimes: api.listOvertimes(),
    reminders: api.listReminders(),
    meta: getMeta(),
  }
}

export default api

import { createBackend, createMemoryBackend, KEYS } from '../backend/index.js'
import { jalaliMonthKey } from '../core/jalali.js'
import {
  buildSnapshot,
  hasSnapshot,
  rangesOverlap,
  resolveEntryAmounts,
  summarizeEntries,
} from '../core/calc.js'
import { applyTheme } from '../core/theme.js'
import { UPDATE_NOTICE_ID } from '../core/version.js'

const SCHEMA_VERSION = 2

const DEFAULT_SETTINGS = {
  displayName: '',
  hourlyRate: 0,
  holidayMultiplier: 1.5,
  theme: 'system',
  timeStepMinutes: 15,
  currencyLabel: 'تومان',
}

const DEFAULT_META = {
  seeded: true,
  version: SCHEMA_VERSION,
  onboardingDone: false,
  onboardingSkippedAt: null,
  installHintDismissedAt: null,
  lastSeenUpdateNotice: null,
  seededAt: null,
}

const listeners = new Set()
let ready = false
let backend = createMemoryBackend()

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function delay(ms = 120) {
  if (backend?.driver === 'memory') return Promise.resolve()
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

function readJson(key, fallback) {
  return backend.get(key, fallback)
}

async function writeJson(key, value) {
  await backend.set(key, value)
}

async function fetchSeed(name, fallback) {
  try {
    if (typeof fetch !== 'function') return structuredClone(fallback)
    const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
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

async function setMeta(patch) {
  const next = ensureMeta({ ...getMeta(), ...patch })
  await writeJson(KEYS.meta, next)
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

async function migrateOvertimesIfNeeded() {
  const meta = getMeta()
  const settings = ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS))
  const all = readJson(KEYS.overtimes, [])
  if (!Array.isArray(all)) {
    await writeJson(KEYS.overtimes, [])
    return
  }
  let changed = false
  const migrated = all.map((entry) => {
    if (hasSnapshot(entry)) return entry
    changed = true
    const snap = buildSnapshot(entry, settings)
    return { ...entry, ...snap }
  })
  if (changed) await writeJson(KEYS.overtimes, migrated)
  if (meta.version < SCHEMA_VERSION) {
    await setMeta({ version: SCHEMA_VERSION })
  }
}

export const api = {
  async init(options = {}) {
    if (ready && !options.force) return getSnapshot()

    backend = options.store || (await createBackend())

    const meta = readJson(KEYS.meta, null)
    if (!meta?.seeded) {
      const [settingsSeed, overtimesSeed, remindersSeed] = await Promise.all([
        fetchSeed('settings', DEFAULT_SETTINGS),
        fetchSeed('overtimes', []),
        fetchSeed('reminders', []),
      ])
      await writeJson(KEYS.settings, ensureSettingsShape(settingsSeed))
      await writeJson(KEYS.overtimes, Array.isArray(overtimesSeed) ? overtimesSeed : [])
      await writeJson(KEYS.reminders, Array.isArray(remindersSeed) ? remindersSeed : [])
      await writeJson(KEYS.meta, {
        ...DEFAULT_META,
        seeded: true,
        version: SCHEMA_VERSION,
        seededAt: new Date().toISOString(),
        onboardingDone: false,
        storageEngine: backend.driver,
      })
    } else {
      await writeJson(KEYS.settings, ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS)))
      if (!Array.isArray(readJson(KEYS.overtimes, []))) await writeJson(KEYS.overtimes, [])
      if (!Array.isArray(readJson(KEYS.reminders, []))) await writeJson(KEYS.reminders, [])
      await setMeta({
        ...ensureMeta(meta),
        seeded: true,
        storageEngine: backend.driver,
      })
      await migrateOvertimesIfNeeded()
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
    await writeJson(KEYS.settings, next)
    await setMeta({
      onboardingDone: true,
      onboardingSkippedAt: skipped ? new Date().toISOString() : null,
    })
    notify()
    return next
  },

  async dismissInstallHint() {
    await setMeta({ installHintDismissedAt: new Date().toISOString() })
    notify()
    return getMeta()
  },

  needsUpdateNotice() {
    return getMeta().lastSeenUpdateNotice !== UPDATE_NOTICE_ID
  },

  async markUpdateNoticeSeen() {
    await setMeta({ lastSeenUpdateNotice: UPDATE_NOTICE_ID })
    return getMeta()
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  getSettings() {
    return ensureSettingsShape(readJson(KEYS.settings, DEFAULT_SETTINGS))
  },

  getStorageInfo() {
    return backend.getInfo()
  },

  async refreshStorageInfo() {
    if (typeof backend.refreshEstimate === 'function') return backend.refreshEstimate()
    return backend.getInfo()
  },

  async updateSettings(patch) {
    await delay()
    const next = ensureSettingsShape({ ...api.getSettings(), ...patch, updatedAt: new Date().toISOString() })
    await writeJson(KEYS.settings, next)
    if (patch.theme != null) applyTheme(next.theme)
    if (Number(next.hourlyRate) > 0) await setMeta({ onboardingDone: true })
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
    return api
      .listOvertimes()
      .filter((item) => item.dateJalali === dateJalali && item.id !== excludeId)
      .filter((item) => rangesOverlap(startTime, endTime, item.startTime, item.endTime))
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
    await writeJson(KEYS.overtimes, all)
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
    await writeJson(KEYS.overtimes, all)
    notify()
    return all[idx]
  },

  async deleteOvertime(id) {
    await delay()
    const all = readJson(KEYS.overtimes, [])
    await writeJson(
      KEYS.overtimes,
      all.filter((item) => item.id !== id),
    )
    notify()
    return true
  },

  monthStats(yearMonth) {
    const settings = api.getSettings()
    const entries = api.listOvertimes({ yearMonth })
    const summary = summarizeEntries(entries, settings)
    return {
      ...summary,
      normalHours: Math.round(summary.normalHours * 100) / 100,
      holidayHours: Math.round(summary.holidayHours * 100) / 100,
      totalHours: Math.round(summary.totalHours * 100) / 100,
      amount: Math.round(summary.amount * 100) / 100,
      count: entries.length,
      currencyLabel: settings.currencyLabel,
    }
  },

  enrich(entry) {
    const resolved = resolveEntryAmounts(entry, api.getSettings())
    return { ...entry, ...resolved, totalHours: resolved.totalHours }
  },

  listReminders() {
    const all = readJson(KEYS.reminders, [])
    return (Array.isArray(all) ? all : [])
      .slice()
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  },

  async createReminder({ text, hasCheckbox }) {
    await delay()
    const item = {
      id: uid('rm'),
      text: (text || '').trim(),
      hasCheckbox: Boolean(hasCheckbox),
      done: false,
      createdAt: new Date().toISOString(),
    }
    if (!item.text) throw new Error('متن یادداشت خالی است')
    const all = readJson(KEYS.reminders, [])
    all.unshift(item)
    await writeJson(KEYS.reminders, all)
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
    await writeJson(KEYS.reminders, all)
    notify()
    return all[idx]
  },

  async toggleReminder(id, done) {
    await delay(80)
    const all = readJson(KEYS.reminders, [])
    const idx = all.findIndex((item) => item.id === id)
    if (idx < 0) throw new Error('یادداشت پیدا نشد')
    all[idx] = { ...all[idx], done: done ?? !all[idx].done }
    await writeJson(KEYS.reminders, all)
    notify()
    return all[idx]
  },

  async deleteReminder(id) {
    await delay()
    const all = readJson(KEYS.reminders, [])
    await writeJson(
      KEYS.reminders,
      all.filter((item) => item.id !== id),
    )
    notify()
    return true
  },

  async exportMonth(yearMonth, format = 'json') {
    await delay(100)
    const settings = api.getSettings()
    const entries = api.listOvertimes({ yearMonth }).map((e) => api.enrich(e))
    const stats = api.monthStats(yearMonth)
    const payload = {
      yearMonth,
      exportedAt: new Date().toISOString(),
      settings: {
        displayName: settings.displayName,
        hourlyRate: settings.hourlyRate,
        holidayMultiplier: settings.holidayMultiplier,
        currencyLabel: settings.currencyLabel,
      },
      stats,
      entries,
    }

    if (format === 'csv') {
      const header = ['شناسه', 'تاریخ', 'شروع', 'پایان', 'تعطیل', 'ساعات', 'مبلغ', 'یادداشت']
      const lines = [header.join(',')]
      entries.forEach((e) => {
        lines.push(
          [
            e.id,
            e.dateJalali,
            e.startTime,
            e.endTime,
            e.isHoliday ? 'بله' : 'خیر',
            e.totalHours,
            e.amount,
            `"${String(e.note || '').replaceAll('"', '""')}"`,
          ].join(','),
        )
      })
      lines.push('')
      lines.push(['خلاصه', '', '', '', '', stats.totalHours, stats.amount, ''].join(','))
      lines.push(['ساعات عادی', stats.normalHours].join(','))
      lines.push(['ساعات تعطیل', stats.holidayHours].join(','))
      const bom = '\uFEFF'
      const blob = new Blob([bom + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
      return { blob, filename: `overtime-${yearMonth}.csv`, mime: 'text/csv' }
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    return { blob, filename: `overtime-${yearMonth}.json`, mime: 'application/json' }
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
      meta: getMeta(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    return { blob, filename: `overtime-backup-${Date.now()}.json`, mime: 'application/json' }
  },

  async restoreBackup(data) {
    await delay()
    const parsed = parseBackupPayload(data)
    await writeJson(KEYS.settings, ensureSettingsShape(parsed.settings))
    await writeJson(KEYS.overtimes, parsed.overtimes)
    await writeJson(KEYS.reminders, parsed.reminders)
    await writeJson(
      KEYS.meta,
      ensureMeta({
        ...parsed.meta,
        seeded: true,
        version: SCHEMA_VERSION,
        restoredAt: new Date().toISOString(),
        storageEngine: backend.driver,
      }),
    )
    await migrateOvertimesIfNeeded()
    applyTheme(api.getSettings().theme)
    notify()
    return true
  },

  async importBackup(data) {
    await delay()
    const parsed = parseBackupPayload(data)
    const settings = ensureSettingsShape({ ...api.getSettings(), ...parsed.settings })
    const overtimes = mergeById(readJson(KEYS.overtimes, []), parsed.overtimes, 'ot')
    const reminders = mergeById(readJson(KEYS.reminders, []), parsed.reminders, 'rm')
    await writeJson(KEYS.settings, { ...settings, updatedAt: new Date().toISOString() })
    await writeJson(KEYS.overtimes, overtimes)
    await writeJson(KEYS.reminders, reminders)
    await setMeta({
      lastImportedAt: new Date().toISOString(),
      storageEngine: backend.driver,
      onboardingDone: Number(settings.hourlyRate) > 0 ? true : getMeta().onboardingDone,
    })
    await migrateOvertimesIfNeeded()
    applyTheme(api.getSettings().theme)
    notify()
    return {
      overtimeCount: overtimes.length,
      reminderCount: reminders.length,
    }
  },

  async resetAll() {
    await delay()
    const store = backend
    await store.clear()
    ready = false
    await api.init({ store, force: true })
    notify()
    return true
  },
}

function mergeById(existing, incoming, prefix) {
  const map = new Map()
  const source = Array.isArray(existing) ? existing : []
  const extra = Array.isArray(incoming) ? incoming : []
  source.forEach((row) => {
    if (row && row.id) map.set(row.id, row)
  })
  extra.forEach((row) => {
    if (!row || typeof row !== 'object') return
    const id = row.id || uid(prefix)
    const prev = map.get(id)
    map.set(id, prev ? { ...prev, ...row, id } : { ...row, id })
  })
  return [...map.values()]
}

function parseBackupPayload(data) {
  if (!data || data.app !== 'overtime-pwa' || !Array.isArray(data.overtimes) || !Array.isArray(data.reminders)) {
    throw new Error('فایل پشتیبان نامعتبر است')
  }
  return {
    settings: data.settings || {},
    overtimes: data.overtimes,
    reminders: data.reminders,
    meta: data.meta || {},
  }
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

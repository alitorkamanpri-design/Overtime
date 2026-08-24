import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { api } from './api.js'
import { createMemoryBackend } from '../backend/memory.js'

async function bootFresh() {
  await api.init({ store: createMemoryBackend(), force: true })
}

describe('api local backend', () => {
  beforeEach(bootFresh)

  it('seeds empty stores and skips onboarding after rate is set', async () => {
    assert.equal(api.needsOnboarding(), true)
    await api.completeOnboarding({ displayName: 'سارا', hourlyRate: 200000, holidayMultiplier: 1.5 })
    assert.equal(api.needsOnboarding(), false)
    assert.equal(api.getSettings().hourlyRate, 200000)
    assert.equal(api.getStorageInfo().driver, 'memory')
  })

  it('creates overtime with amount snapshot', async () => {
    await api.updateSettings({ hourlyRate: 100000, holidayMultiplier: 2 })
    const entry = await api.createOvertime({
      dateJalali: '1405-05-02',
      startTime: '18:00',
      endTime: '21:00',
      isHoliday: true,
      note: 'شبکاری',
    })
    assert.equal(entry.amount, 600000)
    assert.equal(entry.rateApplied, 100000)
    assert.equal(entry.holidayHours, 3)
    const listed = api.listOvertimes({ yearMonth: '1405-05' })
    assert.equal(listed.length, 1)
    const stats = api.monthStats('1405-05')
    assert.equal(stats.amount, 600000)
    await api.updateSettings({ hourlyRate: 1 })
    assert.equal(api.monthStats('1405-05').amount, 600000)
  })

  it('round-trips backup restore', async () => {
    await api.updateSettings({ hourlyRate: 80000, displayName: 'نادر' })
    await api.createOvertime({
      dateJalali: '1405-01-10',
      startTime: '08:00',
      endTime: '10:00',
      isHoliday: false,
      note: '',
    })
    await api.createReminder({ text: 'تسویه', hasCheckbox: true })
    const file = await api.exportBackup()
    const payload = JSON.parse(await file.blob.text())
    await api.resetAll()
    assert.equal(api.listOvertimes().length, 0)
    await api.restoreBackup(payload)
    assert.equal(api.getSettings().displayName, 'نادر')
    assert.equal(api.listOvertimes().length, 1)
    assert.equal(api.listReminders().length, 1)
  })

  it('rejects invalid backup files', async () => {
    await assert.rejects(() => api.restoreBackup({ app: 'nope' }), /نامعتبر/)
  })
})

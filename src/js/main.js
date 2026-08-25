import '../css/main.css'
import { registerSW } from 'virtual:pwa-register'
import { api } from '../api/api.js'
import { applyTheme, watchSystemTheme } from '../core/theme.js'
import { setGlobalLoading, showToast } from '../ui/feedback.js'
import { startRouter } from '../router.js'
import { initInstallCapture } from '../pwa/install.js'
import { applyShellUpdate, consumeIncomingBackup, initFileLaunch } from '../pwa/incoming.js'
import { openUpdateDialog } from '../ui/updateDialog.js'
import { importBackupFile } from '../core/backupFile.js'

initInstallCapture()
registerSW({ immediate: true })

async function ingestBackupData(data, { toast = true } = {}) {
  await withSafeImport(() => api.importBackup(data))
  if (toast) showToast('بک‌آپ اضافه شد', 'success')
}

async function ingestBackupFile(file) {
  await withSafeImport(() => importBackupFile(file))
  showToast('بک‌آپ اضافه شد', 'success')
}

async function withSafeImport(fn) {
  setGlobalLoading(true, 'در حال افزودن بک‌آپ…')
  try {
    await fn()
  } finally {
    setGlobalLoading(false)
  }
}

async function maybeApplyIncomingBackup() {
  const incoming = await consumeIncomingBackup()
  if (!incoming) return
  try {
    await ingestBackupData(incoming)
  } catch (err) {
    showToast(err.message || 'فایل پشتیبان نامعتبر است', 'error')
  }
}

async function maybeShowUpdateNotice() {
  if (!api.needsUpdateNotice()) return
  await openUpdateDialog({
    onConfirm: async () => {
      await api.markUpdateNoticeSeen()
      await applyShellUpdate()
      location.reload()
    },
  })
}

async function boot() {
  const headerEl = document.getElementById('app-header')
  const mainEl = document.getElementById('app-main')
  const navEl = document.getElementById('app-nav')

  setGlobalLoading(true, 'در حال آماده‌سازی…')
  try {
    await api.init()
    applyTheme(api.getSettings().theme)
    watchSystemTheme(() => api.getSettings().theme)

    initFileLaunch(async (file) => {
      try {
        await ingestBackupFile(file)
      } catch (err) {
        showToast(err.message || 'فایل پشتیبان نامعتبر است', 'error')
      }
    })

    await maybeApplyIncomingBackup()

    if (api.needsOnboarding()) {
      location.hash = '#/onboarding'
    } else if (!location.hash || location.hash === '#') {
      location.hash = '#/month'
    }

    startRouter({ headerEl, mainEl, navEl })
    setGlobalLoading(false)
    await maybeShowUpdateNotice()
  } catch (err) {
    console.error(err)
    showToast('خطا در راه‌اندازی اپ', 'error')
    mainEl.innerHTML = `<p class="text-danger p-3xl">راه‌اندازی ناموفق بود. صفحه را رفرش کنید.</p>`
    setGlobalLoading(false)
  }
}

boot()

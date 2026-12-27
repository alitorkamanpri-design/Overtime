import '../css/main.css'
import { registerSW } from 'virtual:pwa-register'
import { api } from '../api/api.js'
import { applyTheme, watchSystemTheme } from '../core/theme.js'
import { setGlobalLoading, showToast, showUpdatePrompt } from '../ui/feedback.js'
import { startRouter } from '../router.js'

const UPDATE_CHECK_MS = 60 * 60 * 1000

function waitForControllerChange(timeoutMs = 2000) {
  if (!('serviceWorker' in navigator)) return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs)
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
  })
}

async function applyPwaUpdate() {
  await updateSW(true)
  await waitForControllerChange()
  window.location.reload()
}

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    showUpdatePrompt({
      onUpdate: () => applyPwaUpdate(),
    })
  },
  onNeedReload() {
    window.location.reload()
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    const checkForUpdate = () => {
      registration.update().catch(() => {})
    }

    setInterval(checkForUpdate, UPDATE_CHECK_MS)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkForUpdate()
    })
  },
})

async function boot() {
  const headerEl = document.getElementById('app-header')
  const mainEl = document.getElementById('app-main')
  const navEl = document.getElementById('app-nav')

  setGlobalLoading(true, 'در حال آماده‌سازی…')
  try {
    await api.init()
    applyTheme(api.getSettings().theme)
    watchSystemTheme(() => api.getSettings().theme)

    if (api.needsOnboarding()) {
      location.hash = '#/onboarding'
    } else if (!location.hash || location.hash === '#') {
      location.hash = '#/month'
    }

    startRouter({ headerEl, mainEl, navEl })
  } catch (err) {
    console.error(err)
    showToast('خطا در راه‌اندازی اپ', 'error')
    mainEl.innerHTML = `<p class="text-danger p-3xl">راه‌اندازی ناموفق بود. صفحه را رفرش کنید.</p>`
  } finally {
    setGlobalLoading(false)
  }
}

boot()

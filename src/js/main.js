import '../css/main.css'
import { registerSW } from 'virtual:pwa-register'
import { api } from '../api/api.js'
import { applyTheme, watchSystemTheme } from '../core/theme.js'
import { setGlobalLoading, showToast } from '../ui/feedback.js'
import { startRouter } from '../router.js'
import { initInstallCapture } from '../pwa/install.js'

initInstallCapture()
registerSW({ immediate: true })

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

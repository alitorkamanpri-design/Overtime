import { el, ui } from './classes.js'
import { createButton } from './components.js'
import {
  canPromptInstall,
  getInstallState,
  isIosSafari,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from '../pwa/install.js'
import { showToast } from './feedback.js'

function driverLabel(driver) {
  if (driver === 'indexeddb') return 'پایگاه محلی گوشی (IndexedDB)'
  if (driver === 'localStorage') return 'حافظه مرورگر (fallback)'
  if (driver === 'memory') return 'حافظه موقت جلسه'
  return driver || 'نامشخص'
}

function formatBytes(n) {
  if (n == null || Number.isNaN(Number(n))) return null
  const value = Number(n)
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${Math.round((value / 1024) * 10) / 10} KB`
  return `${Math.round((value / (1024 * 1024)) * 10) / 10} MB`
}

export function renderStorageCard(info) {
  const persisted = Boolean(info?.persisted)
  const card = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` }, [
    el('h3', { className: ui.sectionTitle, text: 'ذخیره روی گوشی' }),
    el('p', {
      className: ui.helper,
      text: persisted
        ? 'داده‌ها در پایگاه محلی همین دستگاه ذخیره می‌شوند و با بستن اپ پاک نمی‌شوند.'
        : 'داده‌ها روی همین دستگاه نوشته می‌شوند. برای ماندگاری بیشتر اپ را نصب کنید تا سیستم آن را پاک نکند.',
    }),
    el('p', {
      className: ui.muted,
      text: `موتور: ${driverLabel(info?.driver)}${info?.opfsEnabled ? ' + نسخه پشتیبان فایل محلی' : ''}`,
    }),
    el('p', {
      className: ui.muted,
      text: persisted
        ? 'ذخیره پایدار فعال است.'
        : info?.persistSupported
          ? 'ذخیره پایدار هنوز تأیید نشده (معمولاً بعد از نصب PWA فعال می‌شود).'
          : 'این مرورگر API ذخیره پایدار را ندارد؛ نصب روی صفحه اصلی توصیه می‌شود.',
    }),
  ])

  if (info?.usage != null && info?.quota != null) {
    card.appendChild(
      el('p', {
        className: ui.muted,
        text: `فضای استفاده‌شده: ${formatBytes(info.usage)} از ${formatBytes(info.quota)}`,
      }),
    )
  }

  return card
}

export function renderInstallCard({ onDismiss } = {}) {
  const wrap = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` })

  const render = (state = getInstallState()) => {
    wrap.innerHTML = ''
    wrap.appendChild(el('h3', { className: ui.sectionTitle, text: 'نصب روی گوشی' }))

    if (state.standalone) {
      wrap.appendChild(
        el('p', {
          className: ui.helper,
          text: 'اپ روی صفحه اصلی نصب شده و به‌صورت مستقل اجرا می‌شود.',
        }),
      )
      return
    }

    wrap.appendChild(
      el('p', {
        className: ui.helper,
        text: 'با نصب، اضافهکاری مثل یک اپ واقعی روی گوشی باز می‌شود و داده در پایگاه محلی دستگاه می‌ماند.',
      }),
    )

    if (state.canPrompt) {
      wrap.appendChild(
        createButton({
          label: 'نصب اپ روی گوشی',
          block: true,
          onClick: async () => {
            const result = await promptInstall()
            if (result.ok) showToast('اپ نصب شد', 'success')
            else if (result.outcome === 'dismissed') showToast('نصب لغو شد')
            else showToast('نصب در این مرورگر در دسترس نیست')
          },
        }),
      )
    } else if (isIosSafari()) {
      wrap.appendChild(
        el('p', {
          className: ui.helper,
          text: 'در Safari دکمه Share را بزنید و Add to Home Screen را انتخاب کنید.',
        }),
      )
    } else {
      wrap.appendChild(
        el('p', {
          className: ui.muted,
          text: 'اگر دکمه نصب نیست، از منوی مرورگر «Add to Home screen» / «Install app» را بزنید. روی localhost و HTTPS کار می‌کند.',
        }),
      )
    }

    if (onDismiss && !state.standalone) {
      wrap.appendChild(
        createButton({
          label: 'بعداً',
          variant: 'ghost',
          onClick: onDismiss,
        }),
      )
    }
  }

  render()
  const unsub = subscribeInstall((state) => {
    if (!wrap.isConnected) {
      unsub()
      return
    }
    render(state)
  })
  return wrap
}

export function renderInstallBanner({ onDismiss } = {}) {
  if (isStandalone() && !canPromptInstall()) return null
  const state = getInstallState()
  if (state.standalone) return null

  const banner = el('div', {
    className: 'rounded-2xl border border-border-medium bg-bg-primary px-lg py-md flex flex-col gap-sm',
    role: 'region',
    'aria-label': 'نصب اپ',
  })
  banner.append(
    el('p', { className: 'text-sm font-medium text-text-primary', text: 'این اپ را روی گوشی نصب کنید' }),
    el('p', {
      className: ui.muted,
      text: state.ios
        ? 'از Share → Add to Home Screen تا داده روی دستگاه بماند.'
        : 'نصب PWA داده را از حالت موقت مرورگر جدا می‌کند.',
    }),
  )

  const row = el('div', { className: 'flex gap-sm' })
  if (state.canPrompt) {
    row.appendChild(
      createButton({
        label: 'نصب',
        onClick: async () => {
          const result = await promptInstall()
          if (result.ok) showToast('اپ نصب شد', 'success')
        },
        attrs: { className: `${ui.btnPrimary} flex-1` },
      }),
    )
  }
  if (onDismiss) {
    row.appendChild(
      createButton({
        label: 'بعداً',
        variant: 'ghost',
        onClick: onDismiss,
        attrs: { className: `${ui.btnGhost} flex-1` },
      }),
    )
  }
  if (row.childNodes.length) banner.appendChild(row)
  return banner
}

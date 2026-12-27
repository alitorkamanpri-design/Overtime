import { el, ui } from './classes.js'
import { createButton } from './components.js'

let toastHost = null

function ensureToastHost() {
  if (toastHost) return toastHost
  toastHost = el('div', {
    className:
      'toast-host fixed left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-sm w-[min(92vw,24rem)] pointer-events-none',
    'aria-live': 'polite',
  })
  document.body.appendChild(toastHost)
  return toastHost
}

export function showToast(message, type = 'info') {
  const host = ensureToastHost()
  host.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite')
  const colors =
    type === 'error'
      ? 'bg-danger text-text-inverse'
      : type === 'success'
        ? 'bg-success text-text-inverse'
        : 'bg-primary text-text-inverse'
  const node = el('div', {
    className: `${colors} rounded-xl px-lg py-md text-sm shadow-md animate-fade-in pointer-events-auto`,
    role: type === 'error' ? 'alert' : 'status',
    text: message,
  })
  host.appendChild(node)
  setTimeout(() => node.remove(), 2800)
}

export function openBottomSheet({
  title,
  body,
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  danger = false,
}) {
  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement
    const overlay = el('div', {
      className: 'fixed inset-0 z-[70] bg-black/40 flex items-end justify-center p-lg safe-bottom-nav',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': title,
    })

    const sheet = el('div', {
      className: `${ui.card} w-full max-w-md animate-sheet-up`,
    })
    const titleId = `sheet-title-${Date.now()}`
    const header = el('div', { className: ui.cardHeader }, [
      el('h2', { id: titleId, className: 'text-lg font-semibold text-text-primary', text: title }),
    ])
    overlay.setAttribute('aria-labelledby', titleId)

    const content = el('div', { className: `${ui.cardPad} pt-lg` }, [
      typeof body === 'string' ? el('p', { className: ui.helper, text: body }) : body,
    ])
    const actions = el('div', { className: 'flex gap-md px-3xl pb-3xl' })

    const close = (result) => {
      document.removeEventListener('keydown', onKey)
      overlay.remove()
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
      resolve(result)
    }

    const cancel = createButton({
      label: cancelLabel,
      variant: 'secondary',
      onClick: () => close(false),
      attrs: { className: `${ui.btnSecondary} flex-1` },
    })
    const confirm = createButton({
      label: confirmLabel,
      variant: danger ? 'danger' : 'primary',
      onClick: () => close(true),
      attrs: { className: `${danger ? ui.btnDanger : ui.btnPrimary} flex-1` },
    })

    actions.append(cancel, confirm)
    sheet.append(header, content, actions)
    overlay.appendChild(sheet)

    const focusables = () =>
      [...sheet.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
        (n) => !n.hasAttribute('disabled'),
      )

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close(false)
        return
      }
      if (e.key !== 'Tab') return
      const nodes = focusables()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false)
    })
    document.addEventListener('keydown', onKey)
    document.body.appendChild(overlay)
    ;(danger ? cancel : confirm).focus()
  })
}

export function showUpdatePrompt({ onUpdate, onLater } = {}) {
  const existing = document.getElementById('pwa-update-prompt')
  if (existing) return existing

  const previouslyFocused = document.activeElement
  const overlay = el('div', {
    id: 'pwa-update-prompt',
    className:
      'pwa-update-prompt fixed inset-0 z-[85] bg-black/40 flex items-end justify-center p-lg safe-bottom-nav',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'pwa-update-title',
  })

  const sheet = el('div', {
    className: `${ui.card} w-full max-w-md animate-sheet-up`,
  })
  const header = el('div', { className: ui.cardHeader }, [
    el('h2', {
      id: 'pwa-update-title',
      className: 'text-lg font-semibold text-text-primary',
      text: 'نسخه جدید آماده است',
    }),
  ])
  const content = el('div', { className: `${ui.cardPad} pt-lg` }, [
    el('p', {
      className: ui.helper,
      text: 'برای جایگزینی نسخه قبلی، روی بارگذاری نسخه جدید بزنید.',
    }),
  ])
  const actions = el('div', { className: 'flex gap-md px-3xl pb-3xl' })

  const close = () => {
    document.removeEventListener('keydown', onKey)
    overlay.remove()
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus()
    }
  }

  const later = createButton({
    label: 'بعداً',
    variant: 'secondary',
    onClick: () => {
      close()
      onLater?.()
    },
    attrs: { className: `${ui.btnSecondary} flex-1` },
  })
  const update = createButton({
    label: 'بارگذاری نسخه جدید',
    variant: 'primary',
    onClick: async () => {
      update.disabled = true
      later.disabled = true
      update.textContent = 'در حال بارگذاری…'
      try {
        await onUpdate?.()
      } catch (err) {
        update.disabled = false
        later.disabled = false
        update.textContent = 'بارگذاری نسخه جدید'
        showToast(err?.message || 'بارگذاری نسخه جدید ناموفق بود', 'error')
      }
    },
    attrs: { className: `${ui.btnPrimary} flex-1` },
  })

  actions.append(later, update)
  sheet.append(header, content, actions)
  overlay.appendChild(sheet)

  const focusables = () =>
    [...sheet.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
      (n) => !n.hasAttribute('disabled'),
    )

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      onLater?.()
      return
    }
    if (e.key !== 'Tab') return
    const nodes = focusables()
    if (!nodes.length) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      close()
      onLater?.()
    }
  })
  document.addEventListener('keydown', onKey)
  document.body.appendChild(overlay)
  update.focus()
  return overlay
}

export function setGlobalLoading(visible, label = 'در حال بارگذاری…') {
  const loader = document.getElementById('global-loader')
  if (!loader) return
  if (visible) {
    loader.hidden = false
    loader.setAttribute('aria-busy', 'true')
    const text = loader.querySelector('[data-loader-text]')
    if (text) text.textContent = label
  } else {
    loader.hidden = true
    loader.setAttribute('aria-busy', 'false')
  }
}

export async function withLoading(fn, label = 'در حال ذخیره…') {
  setGlobalLoading(true, label)
  try {
    return await fn()
  } finally {
    setGlobalLoading(false)
  }
}

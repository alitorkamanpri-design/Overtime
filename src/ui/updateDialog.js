import { el, ui } from './classes.js'
import { createButton } from './components.js'
import { UPDATE_NOTICE_BODY, UPDATE_NOTICE_TITLE } from '../core/version.js'

export function openUpdateDialog({ onConfirm }) {
  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement
    const overlay = el('div', {
      className:
        'fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-lg safe-top',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'ow-update-title',
    })

    const card = el('div', {
      className: `${ui.card} w-full max-w-sm animate-fade-in overflow-hidden`,
    })

    const header = el('div', { className: 'px-3xl pt-3xl pb-md flex flex-col gap-sm' }, [
      el('p', { className: ui.muted, text: 'نسخه جدید' }),
      el('h2', {
        id: 'ow-update-title',
        className: 'text-2xl font-semibold text-primary leading-snug',
        text: UPDATE_NOTICE_TITLE,
      }),
    ])

    const body = el('div', { className: 'px-3xl pb-lg' }, [
      el('p', { className: `${ui.helper} text-pretty`, text: UPDATE_NOTICE_BODY }),
    ])

    const footer = el('div', { className: 'px-3xl pb-3xl pt-sm' })
    const btn = createButton({
      label: 'اعمال بروزرسانی',
      type: 'button',
      block: true,
      onClick: async () => {
        btn.disabled = true
        btn.textContent = 'در حال پاک‌سازی کش…'
        try {
          await onConfirm?.()
        } finally {
          overlay.remove()
          if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
            previouslyFocused.focus()
          }
          resolve(true)
        }
      },
    })
    footer.appendChild(btn)

    card.append(header, body, footer)
    overlay.appendChild(card)
    document.body.appendChild(overlay)
    btn.focus()
  })
}

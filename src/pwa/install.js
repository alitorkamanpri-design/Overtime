let deferredPrompt = null
const listeners = new Set()

function emit(state) {
  listeners.forEach((fn) => {
    try {
      fn(state)
    } catch (err) {
      console.error(err)
    }
  })
}

export function isStandalone() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.navigator?.standalone === true
  )
}

export function isIosSafari() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const iOS = /iphone|ipad|ipod/i.test(ua)
  const webkit = /webkit/i.test(ua)
  const criOS = /crios/i.test(ua)
  const fxIOS = /fxios/i.test(ua)
  return iOS && webkit && !criOS && !fxIOS
}

export function canPromptInstall() {
  return Boolean(deferredPrompt)
}

export function getInstallState() {
  return {
    standalone: isStandalone(),
    canPrompt: canPromptInstall(),
    ios: isIosSafari(),
  }
}

export function subscribeInstall(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export async function promptInstall() {
  if (!deferredPrompt) return { ok: false, outcome: 'unavailable' }
  deferredPrompt.prompt()
  const choice = await deferredPrompt.userChoice
  deferredPrompt = null
  emit(getInstallState())
  return { ok: choice.outcome === 'accepted', outcome: choice.outcome }
}

export function initInstallCapture() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    emit(getInstallState())
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    emit({ ...getInstallState(), standalone: true, canPrompt: false })
  })
}

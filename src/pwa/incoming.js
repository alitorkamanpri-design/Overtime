const INCOMING_CACHE = 'ow-incoming-backup'
const INCOMING_URL = '/incoming-backup.json'

export async function consumeIncomingBackup() {
  if (typeof caches === 'undefined') return null
  try {
    const cache = await caches.open(INCOMING_CACHE)
    const res = await cache.match(INCOMING_URL)
    if (!res) return null
    const text = await res.text()
    await cache.delete(INCOMING_URL)
    if (!text) return null
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function initFileLaunch(onFile) {
  if (typeof window === 'undefined' || !('launchQueue' in window)) return
  window.launchQueue.setConsumer(async (launchParams) => {
    const files = launchParams.files || []
    for (const handle of files) {
      try {
        const file = await handle.getFile()
        await onFile(file)
      } catch (err) {
        console.error(err)
      }
    }
  })
}

export async function applyShellUpdate() {
  if (typeof caches !== 'undefined') {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key !== INCOMING_CACHE).map((key) => caches.delete(key)))
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    const regs = await navigator.serviceWorker.getRegistrations()
    await Promise.all(
      regs.map(async (reg) => {
        try {
          await reg.update()
        } catch {
          /* ignore */
        }
      }),
    )
  }
}

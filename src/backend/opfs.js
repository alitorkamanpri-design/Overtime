import { BACKEND_APP_ID, OPFS_FILE } from './keys.js'

export function isOpfsAvailable() {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function'
}

export async function readOpfsSnapshot() {
  if (!isOpfsAvailable()) return null
  try {
    const root = await navigator.storage.getDirectory()
    const handle = await root.getFileHandle(OPFS_FILE)
    const file = await handle.getFile()
    const data = JSON.parse(await file.text())
    if (!data || data.app !== BACKEND_APP_ID || !data.keys || typeof data.keys !== 'object') return null
    return data.keys
  } catch {
    return null
  }
}

export async function writeOpfsSnapshot(keys) {
  if (!isOpfsAvailable()) return false
  try {
    const root = await navigator.storage.getDirectory()
    const handle = await root.getFileHandle(OPFS_FILE, { create: true })
    const writable = await handle.createWritable()
    await writable.write(
      JSON.stringify({
        app: BACKEND_APP_ID,
        schemaVersion: 2,
        savedAt: new Date().toISOString(),
        keys,
      }),
    )
    await writable.close()
    return true
  } catch {
    return false
  }
}

export async function clearOpfsSnapshot() {
  if (!isOpfsAvailable()) return
  try {
    const root = await navigator.storage.getDirectory()
    await root.removeEntry(OPFS_FILE)
  } catch {
    /* already gone */
  }
}

export async function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || typeof navigator.storage?.persist !== 'function') {
    return { supported: false, persisted: false }
  }
  try {
    const already = typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false
    if (already) return { supported: true, persisted: true }
    const granted = await navigator.storage.persist()
    return { supported: true, persisted: Boolean(granted) }
  } catch {
    return { supported: true, persisted: false }
  }
}

export async function estimateStorage() {
  if (typeof navigator === 'undefined' || typeof navigator.storage?.estimate !== 'function') {
    return { usage: null, quota: null }
  }
  try {
    const est = await navigator.storage.estimate()
    return { usage: est.usage ?? null, quota: est.quota ?? null }
  } catch {
    return { usage: null, quota: null }
  }
}

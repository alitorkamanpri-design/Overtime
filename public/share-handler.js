self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'POST') return
  const url = new URL(event.request.url)
  if (!url.pathname.endsWith('/share-backup')) return

  event.respondWith(
    (async () => {
      try {
        const form = await event.request.formData()
        const file = form.get('backup') || form.get('file') || [...form.values()].find((v) => v instanceof File)
        if (file) {
          const text = typeof file.text === 'function' ? await file.text() : String(file)
          const cache = await caches.open('ow-incoming-backup')
          await cache.put(
            '/incoming-backup.json',
            new Response(text, { headers: { 'Content-Type': 'application/json' } }),
          )
        }
      } catch (err) {
        console.error('[overtime] share target failed', err)
      }
      const dest = new URL('./#/profile?backup=1', self.registration.scope)
      return Response.redirect(dest.href, 303)
    })(),
  )
})

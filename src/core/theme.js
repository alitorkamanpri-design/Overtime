const THEME_ATTR = 'data-theme'

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveTheme(preference = 'system') {
  if (preference === 'light' || preference === 'dark') return preference
  return systemTheme()
}

export function applyTheme(preference = 'system') {
  const resolved = resolveTheme(preference)
  document.documentElement.setAttribute(THEME_ATTR, resolved)
  document.documentElement.style.colorScheme = resolved

  const color = getComputedStyle(document.documentElement).getPropertyValue('--ow-theme-color').trim() || '#1e3a5f'
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', color)
  return resolved
}

export function watchSystemTheme(preferenceGetter, onChange) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = () => {
    const pref = preferenceGetter()
    if (pref === 'system') {
      const resolved = applyTheme('system')
      onChange?.(resolved)
    }
  }
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}

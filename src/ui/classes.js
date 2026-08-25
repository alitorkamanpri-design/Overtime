/** Shared Tailwind class recipes — keep identical across the app */

export const ui = {
  btnPrimary:
    'bg-primary text-text-inverse px-xl py-md rounded-xl font-semibold text-base leading-normal hover:-translate-y-0.5 hover:shadow-button transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none',
  btnSecondary:
    'bg-bg-secondary text-text-primary border border-border-medium px-xl py-md rounded-xl font-medium text-base leading-normal hover:bg-bg-tertiary hover:border-primary transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none',
  btnGhost:
    'bg-transparent text-text-secondary px-md py-sm rounded-xl font-medium text-sm leading-normal hover:bg-bg-tertiary hover:text-primary transition-all duration-200 inline-flex items-center justify-center gap-2',
  btnDanger:
    'bg-danger text-text-inverse px-xl py-md rounded-xl font-medium text-base leading-normal hover:opacity-90 transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none',
  btnIcon:
    'inline-flex items-center justify-center w-10 h-10 rounded-xl text-text-secondary hover:bg-bg-tertiary transition-all duration-200',
  btnBlock: 'w-full',

  card: 'bg-bg-primary border border-border-medium rounded-3xl shadow-md overflow-hidden',
  cardPad: 'p-3xl',
  cardHeader: 'px-3xl py-xl border-b border-border-light',

  inputWrap:
    'border border-border-medium rounded-xl overflow-hidden focus-within:border-primary focus-within:shadow-focus transition-all duration-200 bg-bg-primary',
  input:
    'w-full px-lg py-md text-base text-text-primary outline-none bg-transparent leading-normal',
  label: 'block text-sm text-text-secondary mb-sm leading-normal',
  fieldError: 'mt-sm text-xs text-danger leading-normal',

  badgeHoliday:
    'inline-flex items-center gap-1.5 bg-badge-holiday-bg text-badge-holiday-fg px-2.5 py-1 rounded-lg text-xs font-medium',
  badgeNormal:
    'inline-flex items-center gap-1.5 bg-badge-normal-bg text-badge-normal-fg px-2.5 py-1 rounded-lg text-xs font-medium',
  badgeSuccess:
    'inline-flex items-center gap-1.5 bg-badge-success-bg text-badge-success-fg px-2.5 py-1 rounded-lg text-xs font-medium',

  statChip: 'flex flex-col gap-xs min-w-0 flex-1 bg-bg-primary border border-border-medium rounded-2xl px-md py-md shadow-sm',
  empty:
    'flex flex-col items-center justify-center text-center gap-md py-4xl px-3xl text-text-secondary',

  sectionTitle: 'text-xl font-semibold text-text-primary leading-snug',
  pageTitle: 'text-2xl font-semibold text-text-primary leading-snug',
  helper: 'text-sm text-text-secondary leading-normal',
  muted: 'text-xs text-text-muted leading-normal',

  navItem:
    'relative flex flex-col items-center justify-center gap-1 flex-1 py-sm text-xs leading-normal transition-colors duration-150',
  navActive: 'text-primary font-semibold',
  navIdle: 'text-text-muted',
  navIndicator: 'absolute top-0 inset-x-6 h-0.5 rounded-full bg-primary',

  switchTrack:
    'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border border-border-medium transition-colors duration-200',
  switchThumb:
    'pointer-events-none absolute top-0.5 h-5 w-5 rounded-full bg-bg-primary shadow-sm transition-all duration-200',

  segment: 'grid grid-cols-3 gap-xs p-xs rounded-xl bg-bg-tertiary border border-border-light',
  segmentBtn: 'rounded-lg py-sm px-xs text-sm leading-normal transition-all duration-200',
  segmentOn: 'bg-primary text-text-inverse font-semibold shadow-sm',
  segmentOff: 'text-text-secondary font-medium hover:text-text-primary',
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag)
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return
    if (key === 'className') node.className = value
    else if (key === 'text') node.textContent = value
    else if (key === 'html') node.innerHTML = value
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value)
    } else if (key === 'dataset' && typeof value === 'object') {
      Object.entries(value).forEach(([dk, dv]) => {
        node.dataset[dk] = dv
      })
    } else if (typeof value === 'boolean') {
      if (value) node.setAttribute(key, '')
    } else {
      node.setAttribute(key, value)
    }
  })
  const list = Array.isArray(children) ? children : [children]
  list.forEach((child) => {
    if (child == null || child === false) return
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)))
    } else {
      node.appendChild(child)
    }
  })
  return node
}

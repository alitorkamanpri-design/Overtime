import { el, ui } from './classes.js'
import { createStatChip } from './components.js'
import { formatHours, formatMoney } from '../core/calc.js'
import { monthLabel } from '../core/jalali.js'

const NAV = [
  { hash: '#/month', label: 'ماه', icon: iconCalendar },
  { hash: '#/register', label: 'ثبت', icon: iconPlus },
  { hash: '#/reminders', label: 'یادداشت', icon: iconNote },
  { hash: '#/profile', label: 'پروفایل', icon: iconUser },
]

function iconCalendar() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
}

function iconPlus() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
}

function iconNote() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 4h10a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 9h6M9 13h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
}

function iconUser() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M5 19a7 7 0 0 1 14 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
}

export function renderHeaderStats(container, { yearMonth, stats }) {
  container.innerHTML = ''
  const wrap = el('header', {
    className: 'sticky top-0 z-40 bg-bg-secondary/95 backdrop-blur border-b border-border-light safe-top',
  })
  const inner = el('div', {
    className: 'max-w-md mx-auto px-lg py-md flex flex-col gap-md',
  })
  inner.appendChild(
    el('div', { className: 'flex items-center justify-between gap-md' }, [
      el('div', {}, [
        el('p', { className: ui.muted, text: 'جمع ماه' }),
        el('h1', { className: 'text-lg font-semibold text-text-primary leading-snug', text: monthLabel(yearMonth) }),
      ]),
      el('span', {
        className: ui.badgeSuccess,
        text: `${stats.count || 0} رکورد`,
      }),
    ]),
  )

  const chips = el('div', { className: 'flex gap-sm' }, [
    createStatChip({
      label: 'ساعات عادی',
      value: formatHours(stats.normalHours),
      hint: 'ساعت',
    }),
    createStatChip({
      label: 'ساعات تعطیل',
      value: formatHours(stats.holidayHours),
      hint: 'ساعت',
    }),
    createStatChip({
      label: 'مبلغ تخمینی',
      value: formatMoney(stats.amount, stats.currencyLabel || 'تومان'),
    }),
  ])
  inner.appendChild(chips)
  wrap.appendChild(inner)
  container.appendChild(wrap)

  requestAnimationFrame(() => {
    document.documentElement.style.setProperty('--header-offset', `${wrap.offsetHeight}px`)
  })
}

export function clearHeaderOffset() {
  document.documentElement.style.setProperty('--header-offset', '0px')
}

export function renderBottomNav(container, activeHash) {
  container.innerHTML = ''
  const nav = el('nav', {
    className:
      'fixed bottom-0 inset-x-0 z-50 bg-bg-primary border-t border-border-light safe-bottom-nav',
    'aria-label': 'ناوبری اصلی',
  })
  const row = el('div', {
    className: 'max-w-md mx-auto flex items-stretch h-16',
  })

  NAV.forEach((item) => {
    const active =
      activeHash === item.hash ||
      (item.hash === '#/month' &&
        (activeHash === '#/' ||
          activeHash === '' ||
          activeHash.startsWith('#/month') ||
          activeHash.startsWith('#/report') ||
          activeHash.startsWith('#/calendar'))) ||
      (item.hash === '#/register' && activeHash.startsWith('#/register')) ||
      (item.hash === '#/reminders' && activeHash.startsWith('#/reminders'))
    const a = el('a', {
      href: item.hash,
      className: `${ui.navItem} ${active ? ui.navActive : ui.navIdle}`,
      'aria-current': active ? 'page' : null,
    })
    a.innerHTML = `${active ? `<span class="${ui.navIndicator}" aria-hidden="true"></span>` : ''}${item.icon()}<span>${item.label}</span>`
    row.appendChild(a)
  })

  nav.appendChild(row)
  container.appendChild(nav)
}

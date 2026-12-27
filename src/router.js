import { renderMonthPage, getSelectedMonth } from './pages/month.js'
import { renderRegisterPage } from './pages/register.js'
import { renderRemindersPage } from './pages/reminders.js'
import { renderProfilePage } from './pages/profile.js'
import { renderOnboardingPage } from './pages/onboarding.js'
import { renderReportPage } from './pages/report.js'
import { renderCalendarPage } from './pages/calendar.js'
import { clearHeaderOffset, renderBottomNav, renderHeaderStats } from './ui/shell.js'
import { api } from './api/api.js'

function parseRoute() {
  const raw = location.hash || '#/month'
  const [path] = raw.split('?')
  const normalized = path === '#/' || path === '#' ? '#/month' : path
  return normalized
}

export function startRouter({ headerEl, mainEl, navEl, onRoute }) {
  const ctx = {
    refresh() {
      render()
    },
  }

  function render() {
    let route = parseRoute()

    if (api.needsOnboarding() && route !== '#/onboarding') {
      location.hash = '#/onboarding'
      route = '#/onboarding'
    }

    const yearMonth = getSelectedMonth()
    const stats = api.monthStats(yearMonth)
    const showStats = route === '#/month'
    const hideNav = route === '#/onboarding'

    headerEl.hidden = !showStats
    if (showStats) {
      renderHeaderStats(headerEl, { yearMonth, stats })
    } else {
      headerEl.innerHTML = ''
      clearHeaderOffset()
    }

    mainEl.innerHTML = ''
    if (route === '#/onboarding') renderOnboardingPage(mainEl, ctx)
    else if (route.startsWith('#/register')) renderRegisterPage(mainEl, ctx)
    else if (route === '#/reminders') renderRemindersPage(mainEl, ctx)
    else if (route === '#/profile') renderProfilePage(mainEl, ctx)
    else if (route === '#/report') renderReportPage(mainEl, ctx)
    else if (route === '#/calendar') renderCalendarPage(mainEl, ctx)
    else renderMonthPage(mainEl, ctx)

    if (hideNav) {
      navEl.innerHTML = ''
      navEl.hidden = true
    } else {
      navEl.hidden = false
      renderBottomNav(navEl, route)
    }

    onRoute?.(route)
    window.scrollTo(0, 0)
  }

  window.addEventListener('hashchange', render)
  api.subscribe(() => render())
  render()
  return { render }
}

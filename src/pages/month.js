import { el, ui } from '../ui/classes.js'
import { createButton, createEmptyState, createKpiCard, createTrendChart } from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { api } from '../api/api.js'
import {
  formatHours,
  formatHoursDelta,
  formatMoney,
  formatMoneyDelta,
  formatPercentDelta,
} from '../core/calc.js'
import { currentMonthKey, displayJalali, monthLabel, shiftMonth, MONTH_NAMES } from '../core/jalali.js'

let selectedMonth = currentMonthKey()

export function getSelectedMonth() {
  return selectedMonth
}

export function setSelectedMonth(month) {
  selectedMonth = month
}

function downloadBlob(file) {
  const url = URL.createObjectURL(file.blob)
  const a = el('a', { href: url, download: file.filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function shortMonthLabel(yearMonth) {
  const month = Number(String(yearMonth).split('-')[1])
  return MONTH_NAMES[month - 1] || yearMonth
}

function directionClass(direction) {
  if (direction === 'up') return 'text-success'
  if (direction === 'down') return 'text-danger'
  return 'text-text-primary'
}

function renderComparison(dashboard) {
  const card = el('section', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-sm` })
  card.appendChild(el('h2', { className: ui.sectionTitle, text: 'مقایسه با ماه قبل' }))

  const comparison = dashboard.comparison
  if (!comparison.available) {
    card.appendChild(
      el('p', {
        className: ui.helper,
        text: `برای مقایسه با ${dashboard.previousLabel} داده‌ای ثبت نشده است.`,
      }),
    )
    return card
  }

  const currency = dashboard.current.currencyLabel || 'تومان'
  const percent = formatPercentDelta(comparison.amountPercent)
  const amountLine = percent
    ? `${formatMoneyDelta(comparison.amountDelta, currency)} (${percent})`
    : formatMoneyDelta(comparison.amountDelta, currency)

  card.append(
    el('p', { className: ui.muted, text: `مرجع: ${dashboard.previousLabel}` }),
    el('p', {
      className: `text-sm font-medium ${directionClass(comparison.amountDirection)}`,
      text: `اختلاف مبلغ تخمینی: ${amountLine}`,
    }),
    el('p', {
      className: `text-sm font-medium ${directionClass(comparison.hoursDirection)}`,
      text: `اختلاف ساعات: ${formatHoursDelta(comparison.hoursDelta)} ساعت`,
    }),
  )

  if (comparison.reason === 'previous-amount-zero') {
    card.appendChild(
      el('p', {
        className: ui.helper,
        text: 'مبلغ ماه مرجع صفر است؛ درصد تغییر نمایش داده نمی‌شود.',
      }),
    )
  }

  return card
}

function renderTrend(dashboard) {
  const card = el('section', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` })
  card.appendChild(el('h2', { className: ui.sectionTitle, text: 'روند ماه‌های اخیر' }))

  if (!dashboard.trendHasData) {
    card.appendChild(el('p', { className: ui.helper, text: 'هنوز داده‌ای برای نمایش روند نیست.' }))
    return card
  }

  const useHours = dashboard.trend.every((point) => !point.amount)
  const metric = useHours ? 'hours' : 'amount'
  const currency = dashboard.current.currencyLabel || 'تومان'
  const summary = dashboard.trend
    .map((point) => {
      const value = useHours
        ? `${formatHours(point.totalHours)} ساعت`
        : formatMoney(point.amount, currency)
      return `${point.label}: ${value}`
    })
    .join('، ')

  card.appendChild(
    createTrendChart({
      points: dashboard.trend.map((point) => ({
        ...point,
        shortLabel: shortMonthLabel(point.yearMonth),
      })),
      selectedKey: dashboard.current.yearMonth,
      metric,
      summaryText: useHours
        ? `روند ساعات شش ماه اخیر. ${summary}`
        : `روند مبلغ تخمینی شش ماه اخیر. ${summary}`,
    }),
  )
  return card
}

function renderKpis(stats) {
  const currency = stats.currencyLabel || 'تومان'
  return el('section', { className: 'flex flex-col gap-sm' }, [
    el('p', {
      className: ui.helper,
      text: 'مبالغ تخمینی هستند و به‌عنوان حقوق قطعی یا تأییدشده شرکت محسوب نمی‌شوند.',
    }),
    el('div', { className: ui.kpiGrid }, [
      createKpiCard({
        label: 'جمع ساعات',
        value: formatHours(stats.totalHours),
        hint: 'ساعت',
      }),
      createKpiCard({
        label: 'مبلغ تخمینی',
        value: formatMoney(stats.amount, currency),
      }),
      createKpiCard({
        label: 'روزهای دارای اضافه‌کاری',
        value: String(stats.workDays || 0),
        hint: 'روز',
      }),
      createKpiCard({
        label: 'میانگین ساعت در روز ثبت‌شده',
        value: formatHours(stats.averageHours),
        hint: 'ساعت',
      }),
    ]),
  ])
}

export function renderMonthPage(root, ctx) {
  selectedMonth = selectedMonth || currentMonthKey()
  const settings = api.getSettings()
  const entries = api.listOvertimes({ yearMonth: selectedMonth }).map((e) => api.enrich(e))
  const dashboard = api.dashboardStats(selectedMonth)

  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })

  const toolbar = el('div', { className: 'flex items-center justify-between gap-md' })
  toolbar.append(
    createButton({
      label: 'ماه قبل',
      variant: 'ghost',
      onClick: () => {
        selectedMonth = shiftMonth(selectedMonth, -1)
        ctx.refresh()
      },
    }),
    el('p', {
      className: 'text-sm font-semibold text-text-primary text-center min-w-0 truncate',
      text: monthLabel(selectedMonth),
    }),
    createButton({
      label: 'ماه بعد',
      variant: 'ghost',
      onClick: () => {
        selectedMonth = shiftMonth(selectedMonth, 1)
        ctx.refresh()
      },
    }),
  )
  page.appendChild(toolbar)

  const shortcuts = el('div', { className: 'flex gap-md' })
  shortcuts.append(
    createButton({
      label: 'تقویم',
      variant: 'secondary',
      onClick: () => {
        location.hash = '#/calendar'
      },
      attrs: { className: `${ui.btnSecondary} flex-1` },
    }),
    createButton({
      label: 'گزارش',
      variant: 'secondary',
      onClick: () => {
        location.hash = '#/report'
      },
      attrs: { className: `${ui.btnSecondary} flex-1` },
    }),
  )
  page.appendChild(shortcuts)

  if (entries.length) {
    page.appendChild(renderKpis(dashboard.current))
  }

  if (entries.length || dashboard.comparison.available || dashboard.trendHasData) {
    page.appendChild(renderComparison(dashboard))
    page.appendChild(renderTrend(dashboard))
  }

  if (entries.length) {
    const actions = el('div', { className: 'flex gap-md' })
    actions.append(
      createButton({
        label: 'خروجی JSON',
        variant: 'secondary',
        onClick: () => exportMonth('json'),
        attrs: { className: `${ui.btnSecondary} flex-1` },
      }),
      createButton({
        label: 'خروجی CSV',
        variant: 'secondary',
        onClick: () => exportMonth('csv'),
        attrs: { className: `${ui.btnSecondary} flex-1` },
      }),
    )
    page.appendChild(actions)
  }

  if (!entries.length) {
    page.appendChild(
      createEmptyState({
        title: 'رکوردی در این ماه نیست',
        description: 'اولین اضافهکاری این ماه را ثبت کنید.',
        action: createButton({
          label: 'ثبت اولین رکورد',
          onClick: () => {
            location.hash = '#/register'
          },
          block: true,
        }),
      }),
    )
  } else {
    const list = el('div', { className: 'flex flex-col gap-md', role: 'list' })
    entries.forEach((entry) => list.appendChild(renderCard(entry, settings, ctx)))
    page.appendChild(list)
  }

  root.appendChild(page)

  async function exportMonth(format) {
    if (!entries.length) {
      const ok = await openBottomSheet({
        title: 'خروجی خالی',
        body: 'رکوردی نیست؛ باز هم خروجی گرفته شود؟',
        confirmLabel: 'خروجی بگیر',
      })
      if (!ok) return
    }
    try {
      const file = await withLoading(() => api.exportMonth(selectedMonth, format), 'در حال ساخت خروجی…')
      downloadBlob(file)
      showToast('خروجی ماه آماده شد', 'success')
    } catch (err) {
      showToast(err.message || 'خطا در خروجی', 'error')
    }
  }
}

function renderCard(entry, settings, ctx) {
  const card = el('article', {
    className: `${ui.card} animate-fade-in`,
    role: 'listitem',
  })
  const body = el('div', { className: ui.cardPad })
  const top = el('div', { className: 'flex items-start justify-between gap-md mb-md' }, [
    el('div', { className: 'min-w-0' }, [
      el('h3', { className: 'text-md font-semibold text-text-primary', text: displayJalali(entry.dateJalali) }),
      el('p', {
        className: ui.helper,
        text: `${entry.startTime} تا ${entry.endTime}`,
      }),
    ]),
    el('span', {
      className: entry.isHoliday ? ui.badgeHoliday : ui.badgeNormal,
      text: entry.isHoliday ? 'تعطیل' : 'عادی',
    }),
  ])

  const meta = el('div', { className: 'flex flex-wrap gap-md mb-md' }, [
    el('span', { className: 'text-sm text-text-secondary', text: `مدت: ${formatHours(entry.totalHours)} ساعت` }),
    el('span', {
      className: 'text-sm font-medium text-success',
      text: formatMoney(entry.amount, settings.currencyLabel),
    }),
  ])

  body.append(top, meta)
  if (entry.note) {
    body.appendChild(el('p', { className: 'text-sm text-text-secondary leading-relaxed mb-md', text: entry.note }))
  }

  const actions = el('div', { className: 'flex gap-sm' })
  actions.append(
    createButton({
      label: 'ویرایش',
      variant: 'secondary',
      onClick: () => {
        location.hash = `#/register?id=${entry.id}`
      },
      attrs: { className: `${ui.btnSecondary} flex-1` },
    }),
    createButton({
      label: 'حذف',
      variant: 'danger',
      onClick: async () => {
        const ok = await openBottomSheet({
          title: 'حذف اضافهکاری',
          body: 'این رکورد برای همیشه حذف شود؟',
          confirmLabel: 'حذف',
          danger: true,
        })
        if (!ok) return
        try {
          await withLoading(() => api.deleteOvertime(entry.id), 'در حال حذف…')
          showToast('حذف شد', 'success')
          ctx.refresh()
        } catch (err) {
          showToast(err.message || 'خطا در حذف', 'error')
        }
      },
      attrs: { className: `${ui.btnDanger} flex-1` },
    }),
  )
  body.appendChild(actions)
  card.appendChild(body)
  return card
}

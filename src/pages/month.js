import { el, ui } from '../ui/classes.js'
import { createButton, createEmptyState } from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { renderInstallBanner } from '../ui/installBanner.js'
import { api } from '../api/api.js'
import { formatHours, formatMoney } from '../core/calc.js'
import { currentMonthKey, displayJalali, monthLabel, shiftMonth } from '../core/jalali.js'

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

export function renderMonthPage(root, ctx) {
  selectedMonth = selectedMonth || currentMonthKey()
  const settings = api.getSettings()
  const entries = api.listOvertimes({ yearMonth: selectedMonth }).map((e) => api.enrich(e))

  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })

  const meta = api.getMeta()
  if (!meta.installHintDismissedAt) {
    const banner = renderInstallBanner({
      onDismiss: async () => {
        await api.dismissInstallHint()
      },
    })
    if (banner) page.appendChild(banner)
  }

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

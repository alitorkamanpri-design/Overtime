import { el, ui } from '../ui/classes.js'
import { createButton } from '../ui/components.js'
import { api } from '../api/api.js'
import {
  WEEKDAY_NAMES,
  currentMonthKey,
  daysInJalaliMonth,
  formatJalali,
  jalaliWeekday,
  monthLabel,
  shiftMonth,
  todayJalaliString,
} from '../core/jalali.js'
import { getSelectedMonth, setSelectedMonth } from './month.js'

export function renderCalendarPage(root, ctx) {
  const yearMonth = getSelectedMonth() || currentMonthKey()
  const [year, month] = yearMonth.split('-').map(Number)
  const days = daysInJalaliMonth(year, month)
  const firstWeekday = jalaliWeekday(formatJalali(year, month, 1)) || 0
  const today = todayJalaliString()
  const coverage = api.holidayCoverage()
  const records = api.listOvertimes({ yearMonth })
  const recordDays = new Set(records.map((item) => item.dateJalali))
  const settings = api.getSettings()

  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })
  page.appendChild(
    el('div', {}, [
      el('h2', { className: ui.pageTitle, text: 'تقویم شمسی' }),
      el('p', {
        className: ui.helper,
        text: 'روزهای دارای رکورد و تعطیل رسمی مشخص شده‌اند. انتخاب روز فقط فرم ثبت را باز می‌کند.',
      }),
    ]),
  )

  const toolbar = el('div', { className: 'flex items-center justify-between gap-md' })
  toolbar.append(
    createButton({
      label: 'ماه قبل',
      variant: 'ghost',
      onClick: () => {
        setSelectedMonth(shiftMonth(yearMonth, -1))
        ctx.refresh()
      },
    }),
    el('p', { className: 'text-sm font-semibold text-text-primary', text: monthLabel(yearMonth) }),
    createButton({
      label: 'ماه بعد',
      variant: 'ghost',
      onClick: () => {
        setSelectedMonth(shiftMonth(yearMonth, 1))
        ctx.refresh()
      },
    }),
  )
  page.appendChild(toolbar)

  const card = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` })
  const head = el('div', { className: 'grid grid-cols-7 gap-xs' })
  WEEKDAY_NAMES.forEach((name) => {
    head.appendChild(el('div', { className: 'text-center text-xs text-text-muted', text: name.slice(0, 1) }))
  })
  card.appendChild(head)

  const grid = el('div', { className: 'grid grid-cols-7 gap-xs', role: 'grid', 'aria-label': monthLabel(yearMonth) })
  for (let i = 0; i < firstWeekday; i += 1) {
    grid.appendChild(el('div', { className: 'h-11' }))
  }
  for (let day = 1; day <= days; day += 1) {
    const dateJalali = formatJalali(year, month, day)
    const holiday = api.holidayInfo(dateJalali)
    const hasRecord = recordDays.has(dateJalali)
    const isFriday = jalaliWeekday(dateJalali) === 6
    const classes = [
      'h-11 rounded-xl text-sm font-medium border transition-colors duration-150',
      dateJalali === today ? 'border-primary' : 'border-border-light',
      holiday?.isOfficialHoliday ? 'bg-badge-holiday-bg text-badge-holiday-fg' : 'bg-bg-primary text-text-primary',
      isFriday && !holiday?.isOfficialHoliday ? 'text-danger' : '',
      hasRecord ? 'ring-2 ring-primary/30' : '',
    ]
    const btn = el('button', {
      type: 'button',
      className: classes.join(' '),
      text: String(day),
      'aria-label': `${day} ${monthLabel(yearMonth)}${holiday?.title ? `، ${holiday.title}` : ''}${hasRecord ? '، دارای رکورد' : ''}`,
      onClick: () => {
        location.hash = `#/register?date=${dateJalali}`
      },
    })
    grid.appendChild(btn)
  }
  card.appendChild(grid)
  card.appendChild(
    el('p', {
      className: ui.muted,
      text: 'حلقه دور روز یعنی رکورد دارد. رنگ کهربایی یعنی تعطیل رسمی. جمعه فقط آخر هفته است.',
    }),
  )
  page.appendChild(card)

  const source = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-sm` }, [
    el('h3', { className: ui.sectionTitle, text: 'منبع تعطیلات' }),
    el('p', { className: ui.helper, text: coverage.source }),
    el('p', { className: ui.helper, text: coverage.sourceDetail }),
    el('p', {
      className: ui.helper,
      text: `سال‌های پوشش‌داده‌شده: ${coverage.years.join('، ')}`,
    }),
    el('p', { className: ui.muted, text: coverage.lunarCaveat }),
    el('p', { className: ui.muted, text: coverage.productNote }),
  ])
  if (!coverage.years.includes(year)) {
    source.appendChild(
      el('p', {
        className: ui.helper,
        text: 'برای این سال فهرست تعطیلات رسمی موجود نیست؛ ثبت همچنان ممکن است و وضعیت تعطیل دستی می‌ماند.',
      }),
    )
  } else if (settings.suggestHolidays === false) {
    source.appendChild(
      el('p', { className: ui.helper, text: 'پیشنهاد خودکار تعطیل در تنظیمات خاموش است.' }),
    )
  }
  page.appendChild(source)

  page.appendChild(
    createButton({
      label: 'بازگشت به داشبورد',
      variant: 'secondary',
      block: true,
      onClick: () => {
        location.hash = '#/month'
      },
    }),
  )

  root.appendChild(page)
}

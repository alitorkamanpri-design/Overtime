import { el, ui } from '../ui/classes.js'
import {
  createButton,
  createField,
  createJalaliStepper,
  createSwitch,
  createTextarea,
} from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { api } from '../api/api.js'
import {
  calcAmount,
  durationHours,
  formatHours,
  formatMoney,
  parseTimeToMinutes,
} from '../core/calc.js'
import { displayJalali, jalaliMonthKey, parseJalali } from '../core/jalali.js'
import { setSelectedMonth } from './month.js'

function getQuery() {
  const raw = location.hash.split('?')[1] || ''
  return new URLSearchParams(raw)
}

function getQueryId() {
  return getQuery().get('id')
}

export function renderRegisterPage(root, ctx) {
  const editId = getQueryId()
  const existing = editId ? api.getOvertime(editId) : null
  const settings = api.getSettings()

  if (editId && !existing) {
    root.innerHTML = ''
    root.appendChild(
      el('section', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md animate-fade-in` }, [
        el('h2', { className: ui.sectionTitle, text: 'رکورد پیدا نشد' }),
        el('p', { className: ui.helper, text: 'شناسه ویرایش نامعتبر است.' }),
        createButton({
          label: 'ثبت جدید',
          onClick: () => {
            location.hash = '#/register'
            ctx.refresh()
          },
          block: true,
        }),
      ]),
    )
    return
  }

  const queryDate = getQuery().get('date')
  const state = {
    dateJalali: existing?.dateJalali || (parseJalali(queryDate) ? queryDate : undefined),
    startTime: existing?.startTime || '18:00',
    endTime: existing?.endTime || '21:00',
    isHoliday: Boolean(existing?.isHoliday),
    note: existing?.note || '',
  }

  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })
  page.appendChild(
    el('div', {}, [
      el('h2', {
        className: ui.pageTitle,
        text: existing ? 'ویرایش اضافهکاری' : 'ثبت اضافهکاری',
      }),
      el('p', {
        className: ui.helper,
        text: 'تاریخ شمسی پیش‌فرض امروز است؛ با انتخابگر سال/ماه/روز تغییرش بده.',
      }),
    ]),
  )

  const form = el('form', {
    className: `${ui.card} ${ui.cardPad} flex flex-col gap-lg`,
    novalidate: true,
  })

  const holidayHint = el('p', { className: ui.muted, text: '' })
  const dateStepper = createJalaliStepper({
    id: 'ot-date',
    value: state.dateJalali || existing?.dateJalali,
    onChange: (v) => {
      state.dateJalali = v
      applyHolidaySuggestion()
      updatePreview()
    },
  })
  state.dateJalali = dateStepper.getValue()

  const startField = createField({
    id: 'ot-start',
    label: 'ساعت شروع',
    type: 'time',
    value: state.startTime,
    attrs: { step: String((settings.timeStepMinutes || 15) * 60) },
  })
  const endField = createField({
    id: 'ot-end',
    label: 'ساعت پایان',
    type: 'time',
    value: state.endTime,
    attrs: { step: String((settings.timeStepMinutes || 15) * 60) },
  })

  const holiday = createSwitch({
    id: 'ot-holiday',
    label: 'روز تعطیل است',
    checked: state.isHoliday,
    onChange: (v) => {
      state.isHoliday = v
      updatePreview()
    },
  })

  const noteField = createTextarea({
    id: 'ot-note',
    label: 'یادداشت (اختیاری)',
    value: state.note,
    placeholder: 'توضیح کوتاه…',
  })

  const preview = el('div', {
    className: 'rounded-2xl bg-bg-secondary border border-border-light p-lg flex flex-col gap-sm',
    'aria-live': 'polite',
  })

  const templates = api.listShiftTemplates()
  const templateWrap = el('div', { className: 'flex flex-col gap-sm' })
  templateWrap.appendChild(el('p', { className: ui.label, text: 'قالب شیفت' }))
  if (!templates.length) {
    templateWrap.appendChild(
      el('p', { className: ui.muted, text: 'قالبی ذخیره نشده. از پروفایل می‌توانید الگوی ساعت بسازید.' }),
    )
  } else {
    const chips = el('div', { className: 'flex flex-wrap gap-sm' })
    templates.forEach((item) => {
      chips.appendChild(
        createButton({
          label: `${item.name} (${item.startTime}–${item.endTime})`,
          variant: 'secondary',
          onClick: () => {
            startField.input.value = item.startTime
            endField.input.value = item.endTime
            updatePreview()
          },
        }),
      )
    })
    templateWrap.appendChild(chips)
  }

  form.append(dateStepper.wrap, holidayHint, templateWrap, startField.wrap, endField.wrap, holiday.row, noteField.wrap, preview)

  const actions = el('div', { className: 'flex flex-col gap-md' })
  actions.appendChild(
    createButton({
      label: existing ? 'به‌روزرسانی' : 'ذخیره',
      type: 'submit',
      block: true,
    }),
  )
  if (existing) {
    actions.appendChild(
      createButton({
        label: 'انصراف',
        variant: 'secondary',
        onClick: () => {
          location.hash = '#/month'
        },
        block: true,
      }),
    )
  }
  form.appendChild(actions)

  const syncState = () => {
    state.dateJalali = dateStepper.getValue()
    state.startTime = startField.input.value
    state.endTime = endField.input.value
    state.note = noteField.input.value
  }

  const applyHolidaySuggestion = () => {
    const info = api.holidayInfo(state.dateJalali)
    if (!settings.suggestHolidays) {
      holidayHint.textContent = ''
      return
    }
    if (!info?.covered) {
      holidayHint.textContent = 'برای این سال فهرست تعطیلات رسمی موجود نیست؛ وضعیت تعطیل را دستی انتخاب کنید.'
      return
    }
    if (!existing && info.covered) {
      state.isHoliday = Boolean(info.isOfficialHoliday)
      holiday.setChecked(state.isHoliday)
    }
    holidayHint.textContent = info.isOfficialHoliday
      ? `پیشنهاد تقویم: ${info.title}. تصمیم نهایی با شماست.`
      : ''
  }

  const updatePreview = () => {
    syncState()
    const hours = durationHours(state.startTime, state.endTime)
    const calc = calcAmount(
      {
        startTime: state.startTime,
        endTime: state.endTime,
        isHoliday: state.isHoliday,
      },
      settings,
    )
    preview.innerHTML = ''
    preview.append(
      el('p', { className: 'text-sm text-text-secondary', text: `مدت: ${formatHours(hours)} ساعت` }),
      el('p', {
        className: 'text-sm text-text-secondary',
        text: state.isHoliday ? `ضریب تعطیل: ×${settings.holidayMultiplier}` : 'ضریب تعطیل: اعمال نمی‌شود',
      }),
      el('p', {
        className: 'text-md font-semibold text-success',
        text: `مبلغ تخمینی: ${formatMoney(calc.amount, settings.currencyLabel)}`,
      }),
      el('p', {
        className: ui.muted,
        text: `نرخ اعمال‌شده روی ذخیره: ${formatMoney(settings.hourlyRate, settings.currencyLabel)}`,
      }),
    )
  }

  ;[startField.input, endField.input, noteField.input].forEach((input) => {
    input.addEventListener('input', updatePreview)
    input.addEventListener('change', updatePreview)
  })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    syncState()
    startField.setError('')
    endField.setError('')

    if (!parseJalali(state.dateJalali)) {
      showToast('تاریخ شمسی معتبر نیست', 'error')
      return
    }
    if (parseTimeToMinutes(state.startTime) == null) {
      startField.setError('ساعت شروع معتبر نیست')
      startField.input.focus()
      return
    }
    if (parseTimeToMinutes(state.endTime) == null) {
      endField.setError('ساعت پایان معتبر نیست')
      endField.input.focus()
      return
    }

    if (state.startTime === state.endTime) {
      const ok24 = await openBottomSheet({
        title: 'مدت ۲۴ ساعته؟',
        body: 'شروع و پایان یکسان است؛ سیستم این را ۲۴ ساعت حساب می‌کند. ادامه می‌دهید؟',
        confirmLabel: 'بله، ادامه',
        cancelLabel: 'اصلاح می‌کنم',
      })
      if (!ok24) return
    }

    const overlaps = api.findOverlaps({
      dateJalali: state.dateJalali,
      startTime: state.startTime,
      endTime: state.endTime,
      excludeId: existing?.id,
    })
    if (overlaps.length) {
      const dates = [...new Set(overlaps.map((item) => displayJalali(item.dateJalali)))].join('، ')
      const ok = await openBottomSheet({
        title: 'همپوشانی زمانی',
        body: `این بازه با ${overlaps.length} رکورد موجود هم‌پوشانی دارد (${dates}). شیفت شبانه با روز مجاور هم بررسی شده. باز هم ذخیره شود؟`,
        confirmLabel: 'ذخیره',
        cancelLabel: 'انصراف',
        danger: true,
      })
      if (!ok) return
    }

    try {
      let saved
      await withLoading(async () => {
        if (existing) saved = await api.updateOvertime(existing.id, state)
        else saved = await api.createOvertime(state)
      })
      setSelectedMonth(jalaliMonthKey(saved.dateJalali))
      showToast(existing ? 'به‌روزرسانی شد' : 'ثبت شد', 'success')
      location.hash = '#/month'
      ctx.refresh()
    } catch (error) {
      showToast(error.message || 'خطا در ذخیره', 'error')
    }
  })

  page.appendChild(form)

  if (!settings.hourlyRate) {
    page.appendChild(
      el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` }, [
        el('p', {
          className: ui.helper,
          text: 'نرخ ساعتی هنوز صفر است. از پروفایل مبلغ هر ساعت را تنظیم کنید.',
        }),
        createButton({
          label: 'رفتن به تنظیمات',
          variant: 'secondary',
          onClick: () => {
            location.hash = '#/profile'
          },
          block: true,
        }),
      ]),
    )
  }

  root.appendChild(page)
  applyHolidaySuggestion()
  updatePreview()
}

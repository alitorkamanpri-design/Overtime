import { el, ui } from '../ui/classes.js'
import { createButton, createField } from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { renderInstallCard, renderStorageCard } from '../ui/installBanner.js'
import { api } from '../api/api.js'
import { applyTheme } from '../core/theme.js'

function downloadBlob(file) {
  const url = URL.createObjectURL(file.blob)
  const a = el('a', { href: url, download: file.filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function renderProfilePage(root, ctx) {
  const settings = api.getSettings()
  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })

  page.appendChild(
    el('div', {}, [
      el('h2', { className: ui.pageTitle, text: 'پروفایل و تنظیمات' }),
      el('p', {
        className: ui.helper,
        text: settings.displayName ? `سلام ${settings.displayName}` : 'تنظیمات محاسبه و ظاهر اپ',
      }),
    ]),
  )

  const storageHost = el('div', {})
  storageHost.appendChild(renderStorageCard(api.getStorageInfo()))
  page.appendChild(storageHost)
  page.appendChild(renderInstallCard())
  api.refreshStorageInfo().then((info) => {
    if (!storageHost.isConnected) return
    storageHost.innerHTML = ''
    storageHost.appendChild(renderStorageCard(info))
  })

  const form = el('form', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-lg` })
  const nameField = createField({
    id: 'pf-name',
    label: 'نام نمایشی',
    value: settings.displayName || '',
    placeholder: 'مثلاً علی',
  })
  const rateField = createField({
    id: 'pf-rate',
    label: `مبلغ هر ساعت (${settings.currencyLabel})`,
    type: 'number',
    value: String(settings.hourlyRate ?? 0),
    attrs: { min: '0', step: '1000', inputmode: 'numeric' },
  })
  const multiField = createField({
    id: 'pf-multi',
    label: 'ضریب روز تعطیل',
    type: 'number',
    value: String(settings.holidayMultiplier ?? 1.5),
    attrs: { min: '1', step: '0.1', inputmode: 'decimal' },
  })

  const themeWrap = el('div', {})
  themeWrap.appendChild(el('label', { className: ui.label, for: 'pf-theme', text: 'حالت نمایش' }))
  themeWrap.appendChild(buildThemeSelect(settings.theme))

  form.append(
    nameField.wrap,
    rateField.wrap,
    el('p', {
      className: ui.muted,
      text: 'نرخ جدید فقط روی ثبت‌های بعدی اثر دارد؛ مبلغ رکوردهای قبلی ثابت می‌ماند.',
    }),
    multiField.wrap,
    themeWrap,
    createButton({ label: 'ذخیره تنظیمات', type: 'submit', block: true }),
  )

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const theme = form.querySelector('#pf-theme')?.value || 'system'
    const patch = {
      displayName: nameField.input.value.trim(),
      hourlyRate: Number(rateField.input.value) || 0,
      holidayMultiplier: Number(multiField.input.value) || 1,
      theme,
    }
    if (patch.hourlyRate < 0) {
      rateField.setError('نرخ ساعتی نامعتبر است')
      rateField.input.focus()
      return
    }
    rateField.setError('')
    if (patch.holidayMultiplier < 1) {
      multiField.setError('ضریب تعطیل باید حداقل ۱ باشد')
      multiField.input.focus()
      return
    }
    multiField.setError('')
    try {
      await withLoading(() => api.updateSettings(patch))
      showToast('تنظیمات ذخیره شد', 'success')
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'خطا', 'error')
    }
  })

  page.appendChild(form)

  const backup = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` }, [
    el('h3', { className: ui.sectionTitle, text: 'پشتیبان‌گیری' }),
    el('p', {
      className: ui.helper,
      text: 'خروجی کامل تنظیمات، اضافهکاری‌ها و یادداشت‌ها برای بازیابی بعدی.',
    }),
    createButton({
      label: 'خروجی پشتیبان',
      variant: 'secondary',
      block: true,
      onClick: async () => {
        try {
          const file = await withLoading(() => api.exportBackup(), 'در حال ساخت پشتیبان…')
          downloadBlob(file)
          showToast('پشتیبان آماده شد', 'success')
        } catch (err) {
          showToast(err.message || 'خطا', 'error')
        }
      },
    }),
    createButton({
      label: 'بازیابی از فایل',
      variant: 'secondary',
      block: true,
      onClick: () => fileInput.click(),
    }),
  ])

  const fileInput = el('input', {
    type: 'file',
    accept: 'application/json,.json',
    className: 'hidden',
  })
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    const ok = await openBottomSheet({
      title: 'بازیابی پشتیبان',
      body: 'داده‌های فعلی با فایل انتخابی جایگزین می‌شوند. ادامه می‌دهید؟',
      confirmLabel: 'بازیابی',
      danger: true,
    })
    if (!ok) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      await withLoading(() => api.restoreBackup(data), 'در حال بازیابی…')
      showToast('بازیابی انجام شد', 'success')
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'فایل نامعتبر است', 'error')
    }
  })
  backup.appendChild(fileInput)
  page.appendChild(backup)

  const dangerZone = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` }, [
    el('h3', { className: ui.sectionTitle, text: 'داده و نسخه' }),
    el('p', { className: ui.helper, text: 'نسخه اپ: ۱.۲.۰' }),
    createButton({
      label: 'اول پشتیبان بگیر',
      variant: 'secondary',
      block: true,
      onClick: async () => {
        try {
          const file = await withLoading(() => api.exportBackup(), 'در حال ساخت پشتیبان…')
          downloadBlob(file)
          showToast('پشتیبان آماده شد', 'success')
        } catch (err) {
          showToast(err.message || 'خطا', 'error')
        }
      },
    }),
    createButton({
      label: 'پاک‌سازی همه داده‌ها',
      variant: 'danger',
      block: true,
      onClick: async () => {
        const ok = await openBottomSheet({
          title: 'پاک‌سازی کامل',
          body: 'همه اضافهکاری‌ها، یادداشت‌ها و تنظیمات پاک می‌شوند. مطمئن هستید؟ پیشنهاد: اول پشتیبان بگیرید.',
          confirmLabel: 'پاک شود',
          danger: true,
        })
        if (!ok) return
        try {
          await withLoading(() => api.resetAll(), 'در حال پاک‌سازی…')
          showToast('داده‌ها ریست شد', 'success')
          location.hash = '#/onboarding'
          ctx.refresh()
        } catch (err) {
          showToast(err.message || 'خطا', 'error')
        }
      },
    }),
  ])

  page.appendChild(dangerZone)
  root.appendChild(page)
}

function buildThemeSelect(current) {
  const wrap = el('div', { className: ui.inputWrap })
  const select = el('select', {
    id: 'pf-theme',
    className: ui.input,
  })
  ;[
    { value: 'system', label: 'خودکار (سیستم)' },
    { value: 'light', label: 'روشن' },
    { value: 'dark', label: 'تاریک' },
  ].forEach((opt) => {
    const option = el('option', { value: opt.value, text: opt.label })
    if (opt.value === current) option.selected = true
    select.appendChild(option)
  })
  select.addEventListener('change', () => {
    applyTheme(select.value)
  })
  wrap.appendChild(select)
  return wrap
}

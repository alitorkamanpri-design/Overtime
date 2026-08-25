import { el, ui } from '../ui/classes.js'
import { createButton, createField, createSegmented } from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { renderInstallCard, renderStorageCard } from '../ui/installBanner.js'
import { api } from '../api/api.js'
import { applyTheme } from '../core/theme.js'
import { APP_VERSION } from '../core/version.js'
import { importBackupFile } from '../core/backupFile.js'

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
        text: settings.displayName ? `سلام ${settings.displayName}` : 'نرخ، ضریب تعطیل و ظاهر اپ',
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

  const themeField = createSegmented({
    name: 'حالت نمایش',
    value: settings.theme || 'system',
    options: [
      { value: 'system', label: 'سیستم' },
      { value: 'light', label: 'روشن' },
      { value: 'dark', label: 'تاریک' },
    ],
    onChange: (v) => applyTheme(v),
  })
  const themeWrap = el('div', {}, [
    el('p', { className: ui.label, text: 'حالت نمایش' }),
    themeField.wrap,
    el('p', {
      className: ui.muted,
      text: 'روشن: کرم و سرمه‌ای · تاریک: طلایی و مشکی',
    }),
  ])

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
    const patch = {
      displayName: nameField.input.value.trim(),
      hourlyRate: Number(rateField.input.value) || 0,
      holidayMultiplier: Number(multiField.input.value) || 1,
      theme: themeField.getValue(),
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

  const fileInput = el('input', {
    type: 'file',
    accept: 'application/json,.json',
    className: 'hidden',
  })

  const backup = el('div', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-md` }, [
    el('h3', { className: ui.sectionTitle, text: 'پشتیبان JSON' }),
    el('p', {
      className: ui.helper,
      text: 'یک فایل JSON بگیرید و همان را با «افزودن بک‌آپ» یا Share به اپ بفرستید تا کامل به داده‌های همین گوشی اضافه شود.',
    }),
    createButton({
      label: 'پشتیبان‌گیری',
      block: true,
      onClick: async () => {
        try {
          const file = await withLoading(() => api.exportBackup(), 'در حال ساخت پشتیبان…')
          downloadBlob(file)
          showToast('فایل JSON آماده شد', 'success')
        } catch (err) {
          showToast(err.message || 'خطا', 'error')
        }
      },
    }),
    createButton({
      label: 'افزودن بک‌آپ',
      variant: 'secondary',
      block: true,
      onClick: () => fileInput.click(),
    }),
    el('p', { className: ui.muted, text: `نسخه اپ: ${APP_VERSION}` }),
  ])

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    const ok = await openBottomSheet({
      title: 'افزودن بک‌آپ',
      body: 'رکوردهای فایل JSON به داده‌های فعلی اضافه می‌شوند. موارد هم‌شناسه به‌روز می‌گردند. ادامه می‌دهید؟',
      confirmLabel: 'افزودن',
    })
    if (!ok) return
    try {
      await withLoading(() => importBackupFile(file), 'در حال افزودن بک‌آپ…')
      showToast('بک‌آپ اضافه شد', 'success')
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'فایل نامعتبر است', 'error')
    }
  })
  backup.appendChild(fileInput)
  page.appendChild(backup)
  root.appendChild(page)
}

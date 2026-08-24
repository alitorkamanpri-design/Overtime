import { el, ui } from '../ui/classes.js'
import { createButton, createField } from '../ui/components.js'
import { showToast, withLoading } from '../ui/feedback.js'
import { api } from '../api/api.js'

export function renderOnboardingPage(root, ctx) {
  const settings = api.getSettings()
  root.innerHTML = ''
  const page = el('section', {
    className: 'animate-fade-in flex flex-col gap-lg py-lg',
  })

  page.append(
    el('div', { className: 'flex flex-col gap-sm' }, [
      el('p', { className: ui.muted, text: 'شروع سریع' }),
      el('h1', { className: ui.pageTitle, text: 'نرخ ساعتی‌ات را تنظیم کن' }),
      el('p', {
        className: ui.helper,
        text: 'برای اینکه جمع ماه معنادار باشد، مبلغ هر ساعت اضافهکاری را وارد کن. واحد پول: تومان.',
      }),
    ]),
  )

  const form = el('form', { className: `${ui.card} ${ui.cardPad} flex flex-col gap-lg` })
  const nameField = createField({
    id: 'ob-name',
    label: 'نام نمایشی (اختیاری)',
    value: settings.displayName || '',
    placeholder: 'مثلاً علی',
  })
  const rateField = createField({
    id: 'ob-rate',
    label: 'مبلغ هر ساعت (تومان)',
    type: 'number',
    value: settings.hourlyRate ? String(settings.hourlyRate) : '',
    attrs: { min: '0', step: '1000', inputmode: 'numeric', required: true },
  })
  const multiField = createField({
    id: 'ob-multi',
    label: 'ضریب روز تعطیل',
    type: 'number',
    value: String(settings.holidayMultiplier || 1.5),
    attrs: { min: '1', step: '0.1', inputmode: 'decimal' },
  })

  form.append(
    nameField.wrap,
    rateField.wrap,
    multiField.wrap,
    createButton({ label: 'شروع کن', type: 'submit', block: true }),
  )

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    rateField.setError('')
    const rate = Number(rateField.input.value)
    const multi = Number(multiField.input.value) || 1.5
    if (!(rate > 0)) {
      rateField.setError('نرخ ساعتی باید بزرگ‌تر از صفر باشد')
      rateField.input.focus()
      return
    }
    if (multi < 1) {
      multiField.setError('ضریب باید حداقل ۱ باشد')
      multiField.input.focus()
      return
    }
    try {
      await withLoading(() =>
        api.completeOnboarding({
          displayName: nameField.input.value,
          hourlyRate: rate,
          holidayMultiplier: multi,
        }),
      )
      showToast('تنظیمات ذخیره شد', 'success')
      location.hash = '#/register'
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'خطا', 'error')
    }
  })

  page.appendChild(form)
  page.appendChild(
    createButton({
      label: 'بعداً تنظیم می‌کنم',
      variant: 'ghost',
      onClick: async () => {
        await withLoading(() => api.completeOnboarding({}, { skipped: true }), '…')
        location.hash = '#/month'
        ctx.refresh()
      },
    }),
  )

  root.appendChild(page)
}

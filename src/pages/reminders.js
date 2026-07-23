import { el, ui } from '../ui/classes.js'
import { createButton, createCheckbox, createEmptyState, createField } from '../ui/components.js'
import { openBottomSheet, showToast, withLoading } from '../ui/feedback.js'
import { api } from '../api/api.js'

export function renderRemindersPage(root, ctx) {
  const items = api.listReminders()
  const showDone = true
  root.innerHTML = ''
  const page = el('section', { className: 'animate-fade-in flex flex-col gap-lg' })
  page.appendChild(
    el('div', {}, [
      el('h2', { className: ui.pageTitle, text: 'یادداشت‌ها' }),
      el('p', {
        className: ui.helper,
        text: 'چک‌لیست محلی روی همین دستگاه. اعلان سیستمی یا یادآوری زمانی ندارد.',
      }),
    ]),
  )

  const formCard = el('form', {
    className: `${ui.card} ${ui.cardPad} flex flex-col gap-lg`,
  })
  const textField = createField({
    id: 'rm-text',
    label: 'متن یادداشت',
    placeholder: 'مثلاً: تحویل گزارش ماهانه',
  })
  let withCheckbox = true
  const check = createCheckbox({
    id: 'rm-has-check',
    label: 'نمایش چک‌باکس کنار متن',
    checked: true,
    onChange: (v) => {
      withCheckbox = v
    },
  })
  formCard.append(textField.wrap, check.wrap, createButton({ label: 'افزودن یادداشت', type: 'submit', block: true }))

  formCard.addEventListener('submit', async (e) => {
    e.preventDefault()
    textField.setError('')
    const text = textField.input.value.trim()
    if (!text) {
      textField.setError('متن یادداشت را بنویسید')
      textField.input.focus()
      return
    }
    try {
      await withLoading(() => api.createReminder({ text, hasCheckbox: withCheckbox }))
      textField.input.value = ''
      showToast('یادداشت اضافه شد', 'success')
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'خطا', 'error')
    }
  })

  page.appendChild(formCard)

  const visible = showDone ? items : items.filter((i) => !i.done)
  if (!visible.length) {
    page.appendChild(
      createEmptyState({
        title: 'یادداشتی ندارید',
        description: 'اولین یادداشت خود را بالا اضافه کنید.',
      }),
    )
  } else {
    const list = el('div', { className: 'flex flex-col gap-md', role: 'list' })
    visible.forEach((item) => list.appendChild(renderNote(item, ctx)))
    page.appendChild(list)
  }

  root.appendChild(page)
}

function renderNote(item, ctx) {
  const card = el('article', {
    className: `${ui.card} ${ui.cardPad} flex items-start gap-md transition-all duration-200 ${
      item.done ? 'opacity-50' : 'opacity-100'
    }`,
    role: 'listitem',
  })

  const box = el('input', {
    type: 'checkbox',
    className: 'w-5 h-5 mt-1 accent-primary shrink-0',
    checked: item.done,
    'aria-checked': item.done ? 'true' : 'false',
    'aria-label': 'انجام شد',
  })
  if (!item.hasCheckbox) {
    box.title = 'برای متن‌های بدون چک‌باکس هم می‌توانید وضعیت انجام را تغییر دهید'
  }
  box.addEventListener('change', async () => {
    try {
      await withLoading(() => api.toggleReminder(item.id, box.checked), 'در حال به‌روزرسانی…')
      ctx.refresh()
    } catch (err) {
      showToast(err.message || 'خطا', 'error')
    }
  })
  card.appendChild(box)

  const content = el('div', { className: 'min-w-0 flex-1' }, [
    el('p', {
      className: `text-base text-text-primary leading-relaxed ${item.done ? 'line-through text-text-muted' : ''}`,
      text: item.text,
    }),
    !item.hasCheckbox
      ? el('p', { className: ui.muted, text: 'یادداشت متنی — وضعیت انجام اختیاری است' })
      : null,
  ])

  const del = createButton({
    label: 'حذف',
    variant: 'ghost',
    onClick: async () => {
      const ok = await openBottomSheet({
        title: 'حذف یادداشت',
        body: 'این یادداشت حذف شود؟',
        confirmLabel: 'حذف',
        danger: true,
      })
      if (!ok) return
      try {
        await withLoading(() => api.deleteReminder(item.id))
        showToast('حذف شد', 'success')
        ctx.refresh()
      } catch (err) {
        showToast(err.message || 'خطا', 'error')
      }
    },
    attrs: { className: `${ui.btnGhost} text-danger shrink-0` },
  })

  card.append(content, del)
  return card
}

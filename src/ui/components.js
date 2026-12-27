import { el, ui } from './classes.js'
import { daysInJalaliMonth, formatJalali, parseJalali, MONTH_NAMES, todayJalaliString } from '../core/jalali.js'

export function createButton({ label, variant = 'primary', type = 'button', onClick, attrs = {}, block = false }) {
  const map = {
    primary: ui.btnPrimary,
    secondary: ui.btnSecondary,
    ghost: ui.btnGhost,
    danger: ui.btnDanger,
  }
  const base = map[variant] || ui.btnPrimary
  return el(
    'button',
    {
      type,
      className: `${base} ${block || variant === 'primary' || variant === 'danger' ? ui.btnBlock : ''}`.trim(),
      onClick,
      ...attrs,
    },
    label,
  )
}

export function createField({ id, label, type = 'text', value = '', placeholder = '', error = '', attrs = {} }) {
  const wrap = el('div', { className: 'w-full' })
  if (label) wrap.appendChild(el('label', { className: ui.label, for: id, text: label }))
  const box = el('div', { className: ui.inputWrap })
  const errorId = `${id}-error`
  const input = el('input', {
    id,
    type,
    className: ui.input,
    value,
    placeholder,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': error ? errorId : null,
    ...attrs,
  })
  box.appendChild(input)
  wrap.appendChild(box)
  const errorEl = el('p', {
    id: errorId,
    className: `${ui.fieldError} ${error ? '' : 'hidden'}`,
    text: error || '',
  })
  wrap.appendChild(errorEl)

  const setError = (msg = '') => {
    if (msg) {
      errorEl.textContent = msg
      errorEl.classList.remove('hidden')
      input.setAttribute('aria-invalid', 'true')
      input.setAttribute('aria-describedby', errorId)
      box.classList.add('input-invalid')
    } else {
      errorEl.textContent = ''
      errorEl.classList.add('hidden')
      input.setAttribute('aria-invalid', 'false')
      input.removeAttribute('aria-describedby')
      box.classList.remove('input-invalid')
    }
  }

  return { wrap, input, setError, box }
}

export function createTextarea({ id, label, value = '', rows = 3, placeholder = '' }) {
  const wrap = el('div', { className: 'w-full' })
  wrap.appendChild(el('label', { className: ui.label, for: id, text: label }))
  const box = el('div', { className: ui.inputWrap })
  const input = el('textarea', {
    id,
    className: `${ui.input} resize-y min-h-24`,
    rows: String(rows),
    placeholder,
    text: value,
  })
  box.appendChild(input)
  wrap.appendChild(box)
  return { wrap, input }
}

export function createSwitch({ id, label, checked = false, onChange }) {
  const row = el('div', { className: 'flex items-center justify-between gap-lg py-sm' })
  const lab = el('label', {
    className: 'text-base text-text-primary leading-normal cursor-pointer',
    for: id,
    text: label,
  })
  const btn = el('button', {
    id,
    type: 'button',
    role: 'switch',
    'aria-checked': checked ? 'true' : 'false',
    'aria-labelledby': undefined,
    className: `${ui.switchTrack} ${checked ? 'bg-primary border-primary' : 'bg-bg-tertiary'}`,
  })
  lab.id = `${id}-label`
  btn.setAttribute('aria-labelledby', lab.id)

  const thumb = el('span', { className: ui.switchThumb })
  btn.appendChild(thumb)

  const placeThumb = (on) => {
    thumb.style.insetInlineStart = on ? 'auto' : '2px'
    thumb.style.insetInlineEnd = on ? '2px' : 'auto'
  }
  placeThumb(checked)

  const setState = (next) => {
    btn.setAttribute('aria-checked', next ? 'true' : 'false')
    btn.className = `${ui.switchTrack} ${next ? 'bg-primary border-primary' : 'bg-bg-tertiary'}`
    placeThumb(next)
  }

  btn.addEventListener('click', () => {
    const next = btn.getAttribute('aria-checked') !== 'true'
    setState(next)
    onChange?.(next)
  })

  row.append(lab, btn)
  return {
    row,
    get checked() {
      return btn.getAttribute('aria-checked') === 'true'
    },
    setChecked: setState,
  }
}

export function createCheckbox({ id, label, checked = false, onChange }) {
  const wrap = el('label', {
    className: 'inline-flex items-center gap-md cursor-pointer select-none',
    for: id,
  })
  const input = el('input', {
    id,
    type: 'checkbox',
    className: 'w-5 h-5 accent-primary',
    checked,
  })
  input.addEventListener('change', () => onChange?.(input.checked))
  wrap.append(input, el('span', { className: 'text-sm text-text-secondary', text: label }))
  return { wrap, input }
}

export function createEmptyState({ title, description, action }) {
  const node = el('div', { className: ui.empty, role: 'status' }, [
    el('p', { className: 'text-lg font-medium text-text-primary', text: title }),
    description ? el('p', { className: ui.helper, text: description }) : null,
  ])
  if (action) node.appendChild(action)
  return node
}

export function createStatChip({ label, value, hint }) {
  return el('div', { className: ui.statChip }, [
    el('span', { className: ui.muted, text: label }),
    el('span', { className: 'text-sm font-semibold text-text-primary leading-snug break-words', text: value }),
    hint ? el('span', { className: ui.muted, text: hint }) : null,
  ])
}

export function createKpiCard({ label, value, hint }) {
  return el('div', { className: ui.kpiCard }, [
    el('span', { className: ui.muted, text: label }),
    el('span', { className: 'text-md font-semibold text-text-primary leading-snug', text: value }),
    hint ? el('span', { className: ui.muted, text: hint }) : null,
  ])
}

function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return
    node.setAttribute(key, String(value))
  })
  const list = Array.isArray(children) ? children : [children]
  list.forEach((child) => {
    if (child == null || child === false) return
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child)
  })
  return node
}

export function createTrendChart({ points = [], selectedKey, metric = 'amount', summaryText }) {
  const wrap = el('figure', { className: `${ui.chartWrap} m-0` })
  const values = points.map((point) => Number(metric === 'hours' ? point.totalHours : point.amount) || 0)
  const max = Math.max(...values, 0)
  const width = 320
  const height = 148
  const padX = 8
  const padTop = 12
  const padBottom = 28
  const chartH = height - padTop - padBottom
  const gap = 8
  const barW = points.length ? (width - padX * 2 - gap * (points.length - 1)) / points.length : 0

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'w-full h-auto',
    role: 'img',
    'aria-label': summaryText || 'نمودار روند ماه‌های اخیر',
    direction: 'ltr',
  })

  points.forEach((point, index) => {
    const value = values[index]
    const barH = max > 0 ? Math.max(value > 0 ? 4 : 0, (value / max) * chartH) : 0
    const x = padX + index * (barW + gap)
    const y = padTop + (chartH - barH)
    const selected = point.yearMonth === selectedKey
    svg.appendChild(
      svgEl('rect', {
        x,
        y: padTop,
        width: barW,
        height: chartH,
        rx: 6,
        fill: 'var(--ow-bg-tertiary)',
      }),
    )
    if (barH > 0) {
      svg.appendChild(
        svgEl('rect', {
          x,
          y,
          width: barW,
          height: barH,
          rx: 6,
          fill: selected ? 'var(--ow-primary)' : 'var(--ow-accent)',
        }),
      )
    }
    const label = svgEl('text', {
      x: x + barW / 2,
      y: height - 8,
      'text-anchor': 'middle',
      fill: 'var(--ow-text-muted)',
      'font-size': '10',
    })
    label.textContent = point.shortLabel || point.label
    svg.appendChild(label)
  })

  wrap.appendChild(svg)
  if (summaryText) {
    wrap.appendChild(el('figcaption', { className: `${ui.helper} mt-sm`, text: summaryText }))
  }
  return wrap
}

export function createJalaliStepper({ id = 'jalali-date', value, onChange }) {
  const parsed = parseJalali(value) || parseJalali(todayJalaliString())
  let year = parsed.year
  let month = parsed.month
  let day = parsed.day

  const wrap = el('div', { className: 'w-full' })
  wrap.appendChild(el('label', { className: ui.label, for: `${id}-day`, text: 'تاریخ شمسی' }))

  const row = el('div', { className: 'grid grid-cols-3 gap-sm' })
  const mkSelect = (sid, labelText) => {
    const box = el('div', { className: ui.inputWrap })
    const select = el('select', {
      id: sid,
      className: ui.input,
      'aria-label': labelText,
    })
    box.appendChild(select)
    return { box, select }
  }

  const yearField = mkSelect(`${id}-year`, 'سال')
  const monthField = mkSelect(`${id}-month`, 'ماه')
  const dayField = mkSelect(`${id}-day`, 'روز')

  for (let y = year - 5; y <= year + 5; y += 1) {
    const opt = el('option', { value: String(y), text: String(y) })
    if (y === year) opt.selected = true
    yearField.select.appendChild(opt)
  }
  MONTH_NAMES.forEach((name, idx) => {
    const opt = el('option', { value: String(idx + 1), text: name })
    if (idx + 1 === month) opt.selected = true
    monthField.select.appendChild(opt)
  })

  const rebuildDays = () => {
    const max = daysInJalaliMonth(year, month)
    if (day > max) day = max
    dayField.select.innerHTML = ''
    for (let d = 1; d <= max; d += 1) {
      const opt = el('option', { value: String(d), text: String(d) })
      if (d === day) opt.selected = true
      dayField.select.appendChild(opt)
    }
  }
  rebuildDays()

  const emit = () => {
    const next = formatJalali(year, month, day)
    onChange?.(next)
  }

  yearField.select.addEventListener('change', () => {
    year = Number(yearField.select.value)
    rebuildDays()
    emit()
  })
  monthField.select.addEventListener('change', () => {
    month = Number(monthField.select.value)
    rebuildDays()
    emit()
  })
  dayField.select.addEventListener('change', () => {
    day = Number(dayField.select.value)
    emit()
  })

  row.append(yearField.box, monthField.box, dayField.box)
  wrap.appendChild(row)
  const hint = el('p', {
    className: ui.muted,
    text: 'سال / ماه / روز — مقدار داخلی به‌صورت خودکار تنظیم می‌شود.',
  })
  wrap.appendChild(hint)

  return {
    wrap,
    getValue: () => formatJalali(year, month, day),
    setValue: (str) => {
      const p = parseJalali(str)
      if (!p) return
      year = p.year
      month = p.month
      day = p.day
      yearField.select.value = String(year)
      monthField.select.value = String(month)
      rebuildDays()
    },
  }
}

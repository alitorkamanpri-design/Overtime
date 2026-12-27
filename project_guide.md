# راهنمای توسعه پروژه — Overtime PWA

> این فایل نقشه راه کامل پروژه برای توسعه‌دهنده انسان یا AI است.
> قبل از هر تغییر، `promt.md` و این فایل را بخوان.

### مستندات محصول و دیزاین
- [`docs/design-audit.md`](docs/design-audit.md) — بازبینی UI / Design System (P0–P2)
- [`docs/PRD-v1.1.md`](docs/PRD-v1.1.md) — PRD قابلیت‌های محصول v1.1

---

## ۱. خلاصه محصول

PWA فارسی/RTL برای ثبت روزانه اضافهکاری با:

- تاریخ شمسی (خودکار از دستگاه + ویرایش دستی)
- ساعت شروع/پایان (ساعت + دقیقه)
- فلگ روز تعطیل + ضریب از تنظیمات
- نرخ ساعتی از تنظیمات و محاسبه خودکار مبلغ
- یادداشت اختیاری روی هر کارت
- آمار هدر: ساعات عادی، ساعات تعطیل، مبلغ کل ماه
- یادآورهای متنی با/بدون چک‌باکس
- پروفایل، تم روشن/تاریک/سیستم، لودینگ سراسری
- ماندگاری در `localStorage` از طریق `api.js`
- خروجی ماهانه JSON/CSV

---

## ۲. استک و ابزار

| مورد | انتخاب |
|------|--------|
| Bundler | Vite |
| UI | Vanilla JS (ES Modules) |
| CSS | Tailwind CSS v4 (`@tailwindcss/vite`) |
| تقویم | jalaali-js |
| PWA | vite-plugin-pwa |
| داده | JSON seed (`public/data`) + localStorage |
| زبان | fa / RTL |

دستورات:

```bash
npm run dev      # http://localhost:3000
npm run build
npm run preview
```

---

## ۳. ساختار پوشه‌ها

```
/
├── index.html
├── uikit.html
├── offline.html
├── public/
│   ├── data/*.json
│   ├── icons/
│   └── manifest.webmanifest
├── src/
│   ├── css/main.css
│   ├── js/main.js
│   ├── router.js
│   ├── api/api.js
│   ├── core/ (calc, jalali, storage, theme)
│   ├── ui/
│   └── pages/
├── changelog.md
├── project_status.md
├── project_guide.md
├── promt.md
├── package.json
└── vite.config.js
```

---

## ۴. مدل داده و محاسبه

نرخ و ضریب همیشه از settings خوانده می‌شوند.

```
amount = (normalHours × rate) + (holidayHours × rate × holidayMultiplier)
```

عبور از نیمه‌شب مجاز است (`end <= start` → +24h).

کلیدهای storage: `ow_settings`, `ow_overtimes`, `ow_reminders`, `ow_meta`

---

## ۵. مسیرهای SPA (hash)

| مسیر | صفحه |
|------|------|
| `#/` یا `#/month` | داشبورد ماه + خروجی |
| `#/calendar` | تقویم شمسی و تعطیلات |
| `#/report` | گزارش بازه‌ای، CSV و چاپ/PDF |
| `#/register` | ثبت |
| `#/register?id=…` | ویرایش |
| `#/register?date=…` | ثبت با تاریخ انتخاب‌شده از تقویم |
| `#/reminders` | یادداشت‌ها |
| `#/profile` | پروفایل، قالب شیفت، پشتیبان |

---

## ۶. فازهای توسعه

### فاز 0 — پی‌ریزی
- [x] اصلاح `promt.md`
- [x] ساخت `project_guide.md`
- [x] Vite + Tailwind v4 + RTL + فونت
- [x] توکن‌های `@theme` + `uikit.html`
- [x] `storage.js` + `api.js` + seed JSON
- [x] `calc.js` + `jalali.js`

### فاز 1 — شل اپ
- [x] Router، Layout، BottomNav، HeaderStats، GlobalLoader
- [x] تم system/light/dark

### فاز 2 — اضافهکاری
- [x] فرم ثبت + اعتبارسنجی + پیش‌نمایش
- [x] لیست ماه، ویرایش، حذف با تأیید
- [x] اتصال آمار هدر

### فاز 3 — یادآور و پروفایل
- [x] CRUD یادآور با چک‌باکس
- [x] تنظیمات نرخ/ضریب/تم/نام
- [x] خروجی ماه

### فاز 4 — PWA و کیفیت
- [x] Manifest + SW + آیکون
- [x] دسترس‌پذیری پایه و ریسپانسیو
- [x] `changelog.md` / `project_status.md`
- [x] تست calc/api + build/preview smoke

### فاز 5 — محصول v1.1 (بر اساس PRD)
- [x] ممیزی UI و نگارش `docs/design-audit.md`
- [x] نگارش `docs/PRD-v1.1.md`
- [x] پیاده‌سازی Design P0
- [x] Onboarding نرخ + snapshot مبلغ + migrate
- [x] Backup/Restore
- [x] Jalali stepper + استراتژی هدر
- [x] Rename یادداشت/چک‌لیست + CSV BOM + empty CTA
- [x] UI Kit زنده از `classes.js`

جزئیات AC و اولویت Must/Should/Could: [`docs/PRD-v1.1.md`](docs/PRD-v1.1.md)

---

## ۷. قوانین کدنویسی برای AI

1. قبل از افزودن UI، توکن لازم را در `@theme` اضافه کن.
2. کلاس‌های دکمه/کارت/اینپوت را از `src/ui/classes.js` بگیر.
3. هر خواندن/نوشتن داده فقط از `api.js`.
4. بعد از تغییر معنادار، `changelog.md` و `project_status.md` را به‌روز کن.
5. انیمیشن حداکثر `duration-300` و هدفمند.
6. تست کن: ثبت → آمار → رفرش → ماندگاری → ویرایش/حذف → خروجی.

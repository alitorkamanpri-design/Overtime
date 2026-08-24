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
- ماندگاری در پایگاه محلی دستگاه (IndexedDB) از طریق `api.js` + آینه OPFS
- خروجی ماهانه JSON/CSV
- نصب به‌عنوان PWA روی صفحه اصلی گوشی

---

## ۲. استک و ابزار

| مورد | انتخاب |
|------|--------|
| Bundler | Vite |
| UI | Vanilla JS (ES Modules) |
| CSS | Tailwind CSS v4 (`@tailwindcss/vite`) |
| تقویم | jalaali-js |
| PWA | vite-plugin-pwa |
| داده | JSON seed (`public/data`) + بک‌اند IndexedDB روی دستگاه |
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
│   ├── backend/ (IndexedDB + persist + OPFS)
│   ├── pwa/ (install prompt)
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
موتور: `src/backend` → IndexedDB (اصلی) / OPFS (آینه) / localStorage (مهاجرت و fallback)

---

## ۵. مسیرهای SPA (hash)

| مسیر | صفحه |
|------|------|
| `#/` یا `#/month` | لیست ماه + خروجی |
| `#/register` | ثبت |
| `#/register?id=…` | ویرایش |
| `#/reminders` | یادآورها |
| `#/profile` | پروفایل |

---

## ۶. فازهای توسعه

### فاز 0 — پی‌ریزی
- [x] اصلاح `promt.md`
- [x] ساخت `project_guide.md`
- [x] Vite + Tailwind v4 + RTL + فونت
- [x] توکن‌های `@theme` + `uikit.html`
- [x] `storage.js` + `api.js` + seed JSON
- [x] بک‌اند دستگاه IndexedDB + persist + OPFS (v1.2)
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
- [x] نصب روی گوشی + ذخیره پایدار (v1.2)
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

### فاز 6 — بک‌اند محلی گوشی (v1.2)
- [x] IndexedDB به‌جای منبع حقیقت مرورگر-only
- [x] مهاجرت localStorage
- [x] persist() و آینه OPFS
- [x] UI نصب PWA

جزئیات AC و اولویت Must/Should/Could: [`docs/PRD-v1.1.md`](docs/PRD-v1.1.md)

---

## ۷. قوانین کدنویسی برای AI

1. قبل از افزودن UI، توکن لازم را در `@theme` اضافه کن.
2. کلاس‌های دکمه/کارت/اینپوت را از `src/ui/classes.js` بگیر.
3. هر خواندن/نوشتن داده فقط از `api.js`.
4. بعد از تغییر معنادار، `changelog.md` و `project_status.md` را به‌روز کن.
5. انیمیشن حداکثر `duration-300` و هدفمند.
6. تست کن: ثبت → آمار → رفرش → ماندگاری → ویرایش/حذف → خروجی.

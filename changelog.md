# Changelog

## 1.2.1 — 2026-08-25

### Added
- پاپ‌آپ «بروزرسانی نسخه ۱.۲» فقط در ورود اول هر نسخه؛ دکمه کش شل را پاک می‌کند نه داده کاربر
- افزودن بک‌آپ JSON به‌صورت ادغام رکوردها + Share Target / File Handler
- فایل `ali.md` برای توضیح بک‌اند IndexedDB و PWA

### Changed
- پروفایل: فقط دو دکمه «پشتیبان‌گیری» و «افزودن بک‌آپ»
- تم تاریک: طیف طلایی / مشکی؛ تم روشن: کرم / سرمه‌ای
- سوئیچ تم سگمنتی (سیستم / روشن / تاریک)
- دیزاین‌سیستم: کارت، سایه، دکمه و فوکوس ظریف‌تر

## 1.2.0 — 2026-08-24

### Added
- بک‌اند محلی دستگاه: IndexedDB به‌عنوان پایگاه داده گوشی (نه فقط localStorage مرورگر)
- ذخیره پایدار با `navigator.storage.persist()` بعد از نصب PWA
- نسخه آینه فایل در Origin Private File System برای دوام بیشتر
- مهاجرت خودکار داده از `localStorage` به IndexedDB
- دکمه/راهنمای نصب PWA روی گوشی (Android prompt + راهنمای iOS Safari)
- بنر نصب در صفحه ماه و کارت وضعیت ذخیره در پروفایل
- تست‌های `calc` / backend حافظه / API با `node --test`

### Changed
- `api.js` روی آداپتر بک‌اند دستگاه کار می‌کند؛ UI همچنان فقط از `api` می‌خواند
- Manifest PWA: آیکون maskable جدا، `id`/`display_override`، قابلیت نصب standalone
- Service Worker دارایی‌ها و JSON اسکلت را برای کار آفلاین کش می‌کند
- کپی پروفایل: داده روی گوشی است، نه «فقط حافظه مرورگر»

### Fixed
- انتخابگر تم در پروفایل به `<select>` وصل نبود و عملاً خالی رندر می‌شد

### Docs
- `project_status.md` / `project_guide.md` / `README.md` / `promt.md` هم‌راستا با v1.2

## 1.1.0 — 2026-07-24

### Added
- Onboarding نرخ در اولین ورود (`#/onboarding`)
- Snapshot مبلغ/نرخ روی هر رکورد + migrate به schema v2
- Backup / Restore کامل از پروفایل
- Jalali date stepper (سال/ماه/روز)
- هشدار همپوشانی زمانی و تأیید بازه ۲۴ ساعته
- CSV با BOM UTF-8 و هدر فارسی + خلاصه
- UI Kit زنده مبتنی بر `classes.js` / `components.js`

### Changed
- Design P0: کنتراست muted، سوئیچ RTL-safe، BottomSheet a11y، safe-area، توست assertive
- هدر آمار فقط روی صفحه ماه
- Rename «یادآور» → «یادداشت / چک‌لیست»
- Empty state ماه با CTA ثبت
- Primary در دارک ثابت (navy)؛ badgeها توکن‌محور
- کپی پروفایل: نرخ جدید فقط روی ثبت‌های بعدی

### Docs
- `docs/design-audit.md`, `docs/PRD-v1.1.md` هم‌راستا با پیاده‌سازی

## Docs — 2026-07-24

### Added
- `docs/design-audit.md` — بازبینی UI / Design System با اولویت P0–P2
- `docs/PRD-v1.1.md` — PRD محصول v1.1 (Must/Should/Could + AC)
- لینک‌دهی در `project_guide.md` و `project_status.md`

## 1.0.0 — 2026-07-24

### Added
- اسکفولد Vite + Tailwind CSS v4 + Vanilla JS (RTL/FA)
- UI Kit و توکن‌های `@theme` در `src/css/main.css` + صفحه `uikit.html`
- لایه داده `src/api/api.js` با seed از `public/data/*.json` و ماندگاری `localStorage`
- موتور محاسبه `calc.js` (عبور از نیمه‌شب + ضریب تعطیل)
- تاریخ شمسی با `jalaali-js`
- صفحات: لیست ماه، ثبت/ویرایش، یادآورها، پروفایل
- هدر آمار (ساعات عادی / تعطیل / مبلغ کل)
- BottomNav موبایل، Global Loader، Toast، BottomSheet تأیید حذف
- تم system / light / dark
- خروجی ماه JSON و CSV
- PWA: manifest + Service Worker (`vite-plugin-pwa`) + آیکون‌ها
- مستندات: `promt.md`, `project_guide.md`, `project_status.md`, `README.md`

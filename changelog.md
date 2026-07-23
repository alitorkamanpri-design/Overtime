# Changelog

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

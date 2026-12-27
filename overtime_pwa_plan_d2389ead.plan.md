---
name: Overtime PWA Plan
overview: پلن مرحله‌به‌مرحله ساخت PWA موبایل‌محور ثبت اضافهکاری با تقویم شمسی، محاسبه ضریب تعطیل، UI Kit، لایه `api.js` + JSON، و ماندگاری داده در localStorage/Cache — با بازبینی محصول/دیزاین‌سیستم/فنی قبل از اجرا.
todos:
  - id: phase-0-foundation
    content: اسکفولد Vite/Tailwind/RTL + UI Kit tokens/components + api.js/storage/calc/jalali + JSON seed
    status: pending
  - id: phase-1-shell
    content: "App shell: router, header stats, bottom nav, global loader, theme system/light/dark"
    status: pending
  - id: phase-2-overtime
    content: ثبت/ویرایش/حذف اضافهکاری + لیست ماه + اتصال محاسبات و آمار هدر
    status: pending
  - id: phase-3-reminders-profile
    content: یادآورها با چک‌باکس + پروفایل/تنظیمات نرخ و ضریب + خروجی ماه
    status: pending
  - id: phase-4-pwa-qa
    content: PWA manifest/SW، پرداخت دسترس‌پذیری/ریسپانسیو، changelog و project_status، بازبینی نهایی سه‌جانبه
    status: pending
isProject: false
---

# پلن جامع PWA ثبت اضافهکاری

## تصمیم فنی ثابت (پیش‌فرض اجرایی)

بر اساس [`promt.md`](promt.md) (استانداردهای عمومی، نه منطق فروشگاه مانلی) و نیاز شما:

- **استک:** Vite + Vanilla JS (ES Modules) + Tailwind CSS + `vite-plugin-pwa`
- **زبان UI:** فارسی، **RTL** کامل
- **تقویم:** جلالی با کتابخانه سبک `jalaali-js` (تاریخ دستگاه → شمسی؛ قابل ویرایش دستی)
- **ذخیره:** `localStorage` منبع حقیقت + Cache API برای دارایی‌های آفلاین PWA
- **لایه داده:** `src/api/api.js` روی فایل‌های JSON اسکلت (`data/*.json`) تا بعداً به بک‌اند وصل شود
- **خارج از اسکوپ الان:** احراز هویت سرور، همگام‌سازی ابری، خروجی PDF/Excel واقعی (خروجی ماه = JSON/CSV قابل دانلود از همان داده محلی)

استانداردهای قابل‌اجرا از `promt.md` که نگه می‌داریم: بدون هاردکد UI، توکن‌ها در `:root`، Mobile-First، Semantic HTML + ARIA، کد ماژولار، تست چرخه‌ای، به‌روزرسانی `changelog.md` و `project_status.md`.

---

## بازبینی سه‌جانبه قبل از اجرا (PM / Design System / Engineering)

این بخش خودِ پلن را یک‌بار نقد و اصلاح کرده است؛ موارد زیر در طراحی نهایی لحاظ شده‌اند:

| زاویه         | مشکل کشف‌شده                                       | اصلاح در پلن                                                                                         |
| ------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| محصول         | «جمع کل اضافهکاری» مبهم بود (ساعت یا مبلغ؟)        | هدر ۳ متریک مشخص: ساعات عادی، ساعات تعطیل، **مبلغ ریالی کل**                                         |
| محصول         | ضریب تعطیل بدون تعریف پایه                         | `holidayMultiplier` فقط روی ساعاتِ روز تعطیل؛ مبلغ = `(ساعت عادی × نرخ) + (ساعت تعطیل × نرخ × ضریب)` |
| محصول         | تداخل یادداشت کارت vs یادداشت یادآوری              | دو موجودیت جدا: `overtime.note` و `reminders[]`                                                      |
| UX            | ویرایش/حذف بدون تأیید                              | حذف با Confirm bottom-sheet؛ ویرایش همان فرم ثبت                                                     |
| UX            | ناوبری بدون تعریف صفحات                            | ۴ تب: ثبت / لیست ماه / یادآورها / پروفایل                                                            |
| Design        | پالت بنفش/کرم AI-default ممنوع (طبق قوانین دیزاین) | تم کاری/مالی: آبی نفتی + سبز محاسبه + خاکستری خنثی؛ دارک/لایت از `prefers-color-scheme` + سوئیچ دستی |
| Engineering   | فقط localStorage شکننده است                        | `api.js` با قرارداد CRUD؛ persistence adapter قابل تعویض به HTTP                                     |
| Engineering   | دقیقه بدون گام                                     | ورودی زمان با گام ۱۵ دقیقه + امکان دقیقه آزاد                                                        |
| Accessibility | چک‌باکس یادآوری فقط خط‌زدن بصری                    | `aria-checked` + کاهش opacity + `line-through`                                                       |

---

## معماری اطلاعات و صفحات

```mermaid
flowchart TB
  subgraph shell [AppShell]
    Header[HeaderStats]
    Main[MainOutlet]
    BottomNav[BottomNav]
    Loader[GlobalLoader]
  end
  BottomNav --> Register[RegisterPage]
  BottomNav --> Monthly[MonthlyListPage]
  BottomNav --> Reminders[RemindersPage]
  BottomNav --> Profile[ProfileSettingsPage]
  Register --> Api[api.js]
  Monthly --> Api
  Reminders --> Api
  Profile --> Api
  Api --> Storage[localStorage]
  Api --> JsonSeed[data/*.json]
  Storage --> Calc[calcEngine]
  Calc --> Header
```

### صفحات (SPA با hash یا history ساده)

1. **ثبت (`#/register`)** — فرم ثبت/ویرایش اضافهکاری
2. **لیست ماه (`#/` یا `#/month`)** — کارت‌های ماه جاری + فیلتر ماه شمسی + دکمه خروجی
3. **یادآورها (`#/reminders`)** — لیست یادداشت با/بدون چک‌باکس
4. **پروفایل (`#/profile`)** — نرخ ساعت، ضریب تعطیل، تم، نام نمایشی، ریست داده

هدر سراسری (روی صفحات ۱ و ۲ پررنگ‌تر): ساعات عادی ماه | ساعات تعطیل ماه | مبلغ کل ماه.

---

## مدل داده JSON (قرارداد بک‌اندآماده)

فایل‌های اولیه در `data/`:

**`settings.json`**

```json
{
  "displayName": "",
  "hourlyRate": 0,
  "holidayMultiplier": 1.5,
  "theme": "system",
  "timeStepMinutes": 15,
  "currencyLabel": "تومان"
}
```

**`overtimes.json`**

```json
[
  {
    "id": "ot_…",
    "dateJalali": "1405-05-02",
    "startTime": "18:00",
    "endTime": "21:30",
    "isHoliday": false,
    "note": "",
    "createdAt": "ISO",
    "updatedAt": "ISO"
  }
]
```

**`reminders.json`**

```json
[
  {
    "id": "rm_…",
    "text": "",
    "hasCheckbox": true,
    "done": false,
    "createdAt": "ISO"
  }
]
```

قوانین محاسبه (موتور خالص در `src/core/calc.js`):

- مدت = اختلاف پایان − شروع؛ اگر پایان ≤ شروع → خطا یا فرض عبور از نیمه‌شب (پیش‌فرض پلن: **عبور از نیمه‌شب مجاز** با محاسبه تا روز بعد)
- `normalHours` / `holidayHours` بر اساس `isHoliday`
- `amount = normalHours * rate + holidayHours * rate * multiplier`
- نرخ و ضریب همیشه از settings خوانده می‌شوند (نه ذخیره‌شده روی کارت) تا تغییر تنظیمات روی جمع ماه اثر بگذارد

---

## لایه `api.js`

مسیر: [`src/api/api.js`](src/api/api.js)

مسئولیت‌ها:

- `init()` — اگر localStorage خالی است، seed از JSON؛ وگرنه hydrate
- CRUD: `getSettings`, `updateSettings`, `listOvertimes({yearMonth})`, `createOvertime`, `updateOvertime`, `deleteOvertime`, `listReminders`, `createReminder`, `toggleReminder`, `deleteReminder`
- `exportMonth(yearMonth)` → Blob JSON/CSV
- `subscribe(listener)` برای ری‌رندر UI
- کلیدهای storage: `ow_settings`, `ow_overtimes`, `ow_reminders`, `ow_meta`
- همه I/O با Promise تا بعداً `fetch('/api/...')` جایگزین شود بدون تغییر UI

---

## UI Kit (فاز صفر — قبل از صفحات)

مسیر: `src/styles/tokens.css` + `src/ui/*` + صفحه مرجع `uikit.html` (یا روت `#/uikit` فقط در dev)

### توکن‌ها (`:root` / `[data-theme="dark"]`)

- رنگ: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-primary`, `--color-success`, `--color-danger`, `--color-border`
- فاصله: `--space-1` … `--space-8`
- تایپ: فونت فارسی خوانا (مثلاً Vazirmatn)، مقیاس `--text-xs` … `--text-xl`
- شعاع/سایه کنترل‌شده (بدون glow و pill افراطی)
- motion: `--duration-fast/normal` + 2–3 انیمیشن هدفمند (ورود کارت، اسکلتون لودینگ، تغییر تم)

### کامپوننت‌های اجباری Kit

- `Button` (primary / ghost / danger)
- `Input`, `TimeField`, `JalaliDateField`
- `Switch` / `Checkbox`
- `Card` (فقط برای تعامل: کارت اضافهکاری و یادآور)
- `BottomSheet` (تأیید حذف)
- `Toast`
- `Skeleton` / `PageLoader` (حالت لودینگ سراسری)
- `BottomNav`
- `StatChip` (هدر آمار)
- `EmptyState`

قانون: هیچ رنگ/فاصلهٔ خام خارج از توکن در صفحات.

---

## مشخصات UX صفحه‌به‌صفحه

### ۱) ثبت اضافهکاری

- تاریخ شمسی پیش‌فرض = امروز دستگاه؛ قابل تغییر
- ساعت شروع/پایان + دقیقه
- سوئیچ «روز تعطیل است»
- یادداشت اختیاری
- پیش‌نمایش زنده: مدت، ضریب اعمال‌شده، مبلغ تخمینی
- CTA: ذخیره / در حالت ویرایش: به‌روزرسانی + انصراف

### ۲) لیست ماه + خروجی

- انتخابگر ماه شمسی
- کارت‌ها: تاریخ، بازه زمانی، بج تعطیل، مدت، مبلغ، یادداشت کوتاه
- اکشن ویرایش / حذف
- دکمه «خروجی ماه» → دانلود فایل

### ۳) یادآورها

- افزودن متن؛ گزینه «با چک‌باکس»
- تیک → خط‌خوردگی + کم‌رنگ
- حذف آیتم

### ۴) پروفایل / تنظیمات

- نام نمایشی
- مبلغ هر ساعت
- ضریب روز تعطیل
- تم: سیستم / روشن / تاریک (پیش‌فرض سیستم = خودکار)
- نسخه اپ + پاک‌سازی داده‌ها

### شل سراسری

- Bottom nav ثابت موبایل
- Global loading روی init و عملیات ذخیره
- Safe-area برای notch

---

## PWA و ماندگاری

- `manifest.webmanifest`: نام، آیکون، `display: standalone`, `dir: rtl`, `lang: fa`
- Service Worker via `vite-plugin-pwa`: precache shell + runtime cache برای فونت/آیکون
- داده کاربر **فقط** در localStorage (نه فقط Cache) تا بعد از رفرش نپرد
- صفحه آفلاین ساده در صورت قطع شبکه برای شل اپ

---

## ساختار پوشه‌ها

```
/
  index.html
  uikit.html
  public/icons/
  data/settings.json
  data/overtimes.json
  data/reminders.json
  src/
    main.js
    router.js
    api/api.js
    core/calc.js
    core/jalali.js
    core/storage.js
    ui/  (کامپوننت‌ها)
    pages/
    styles/tokens.css
    styles/app.css
  changelog.md
  project_status.md
  package.json
  vite.config.js
  tailwind.config.js
  promt.md
```

---

## فازبندی اجرا (مرحله‌به‌مرحله)

### فاز 0 — پی‌ریزی

- اسکفولد Vite + Tailwind + RTL + فونت
- توکن‌ها و `uikit.html`
- `storage.js` + `api.js` + seed JSON
- `calc.js` + تست دستی سناریوهای محاسبه

### فاز 1 — شل اپ

- Router، Layout، BottomNav، HeaderStats، GlobalLoader
- تم سیستم/دستی

### فاز 2 — ثبت و CRUD اضافهکاری

- فرم ثبت + اعتبارسنجی
- لیست ماه، ویرایش، حذف با تأیید
- اتصال آمار هدر

### فاز 3 — یادآورها و پروفایل

- CRUD یادآور با چک‌باکس
- تنظیمات نرخ/ضریب/تم/نام
- خروجی ماه

### فاز 4 — PWA و پرداخت کیفیت

- Manifest + SW + آیکون‌ها
- اسکلتون/لودینگ سراسری
- دسترس‌پذیری، ریسپانسیو تا دسکتاپ (محتوا max-width موبایل‌محور)
- بازبینی نهایی UI Kit در کل صفحات
- به‌روزرسانی `changelog.md` و `project_status.md`

### فاز 5 — بازبینی نهایی سه‌جانبه (پس از پیاده‌سازی)

- محصول: جریان ثبت → آمار → خروجی بدون بن‌بست
- دیزاین‌سیستم: یکپارچگی توکن/فاصله/حرکت
- فنی: بدون dead code، API یکدست، داده پس از refresh پایدار

---

## معیار پذیرش (Definition of Done)

- ثبت با تاریخ شمسی خودکار/دستی، زمان دقیق، تعطیل، یادداشت
- محاسبه صحیح با نرخ و ضریب تنظیمات
- آمار هدر هم‌زمان با داده
- ویرایش/حذف کارت‌ها
- یادآور با حالت انجام‌شده
- تم خودکار + دستی
- لودینگ در init و save
- داده بعد از refresh باقی می‌ماند
- نصب‌پذیر به‌عنوان PWA (حداقل در Chromium)
- UI Kit مرجع قبل/هم‌راستا با صفحات
- `api.js` تنها نقطه دسترسی داده برای UI

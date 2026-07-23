# Design System & UI Audit — Overtime PWA

**نسخه ممیزی:** 1.0  
**تاریخ:** 2026-07-24  
**محدوده:** `src/css/main.css`, `src/ui/*`, `src/pages/*`, `index.html`, `uikit.html`  
**مرجع محصول بعدی:** [`PRD-v1.1.md`](./PRD-v1.1.md)

---

## خلاصه اجرایی

پایه دیزاین‌سیستم قوی است: توکن معنایی، RTL، recipe مشترک، پیش‌نمایش زنده ثبت، تأیید حذف، BottomNav دسترس‌پذیر.  
شکاف‌های اصلی: **کنتراست muted**، **سوئیچ RTL**، **a11y شیت**، **خطای فرم بدون ARIA**، و **drift بین `uikit.html` و `classes.js`**.

---

## نقاط قوت

- توکن‌های معنایی + تم `data-theme` در [`src/css/main.css`](../src/css/main.css)
- کلاس‌های یکپارچه در [`src/ui/classes.js`](../src/ui/classes.js)
- Skip link، empty state، `aria-live` در پیش‌نمایش ثبت
- BottomNav با `aria-label` / `aria-current`
- ستون موبایل `max-w-md` و Mobile-First منسجم
- تأیید حذف با BottomSheet؛ جداسازی danger zone در پروفایل

---

## P0 — اصلاح فوری (اعتماد، دسترس‌پذیری، موبایل)

| # | مشکل | محل | اصلاح |
|---|------|------|--------|
| 1 | `--ow-text-muted` کنتراست ضعیف (تقریباً زیر AA) روی chip/helper | `src/css/main.css` | تیره‌تر کردن muted در light و dark |
| 2 | Thumb سوئیچ با `left`/`right` در RTL می‌شکند | `src/ui/components.js` | `inset-inline-start` / `inset-inline-end` |
| 3 | هدر چسبان بدون `safe-area-inset-top`؛ توست روی هدر می‌افتد | `src/ui/shell.js`, `src/ui/feedback.js` | padding امن هدر + offset توست زیر هدر |
| 4 | BottomSheet بدون focus trap / Escape / بازگردانی فوکوس؛ فوکوس اولیه روی Confirm در حذف خطرناک است | `src/ui/feedback.js` | trap + Escape؛ در danger فوکوس اولیه روی Cancel |
| 5 | خطای ثبت فقط در `errorBox`؛ بدون `aria-invalid` و فوکوس فیلد | `src/pages/register.js` | اتصال به `createField({ error })` + فوکوس اولین خطا |
| 6 | `uikit.html` از `classes.js` جدا شده و drift دارد | `uikit.html` | رندر Kit از همان recipeها / کامپوننت‌ها |

### جزئیات P0

#### 1) کنتراست muted
- Light: `#94a3b8` روی سفید برای `text-xs` کافی نیست.
- Dark: `#64748b` روی `#0b1220` برای لیبل‌های کوچک ضعیف است.
- هدف: حداقل کنتراست AA برای متن غیرتزیینی (~4.5:1 برای متن کوچک، یا محدود کردن muted فقط به meta واقعاً ثانویه).

#### 2) سوئیچ RTL
- وضعیت فعلی thumb با کلاس‌های فیزیکی `left-0.5` / `right-0.5` جابه‌جا می‌شود.
- در `dir="rtl"` جای on/off معکوس یا ناپایدار دیده می‌شود.
- اصلاح: منطق inline (`start`/`end`) یا کلاس‌های منطقی Tailwind.

#### 3) Safe area و توست
- Sticky header در PWA iOS زیر notch می‌رود اگر `env(safe-area-inset-top)` نباشد.
- Toast در `top-lg` با هدر آمار ماه/ثبت برخورد می‌کند.
- اصلاح: `padding-top: env(safe-area-inset-top)` روی هدر؛ توست با `top` وابسته به ارتفاع هدر یا زیر آن.

#### 4) BottomSheet a11y
- نیاز: focus trap داخل شیت، بستن با Escape، بازگردانی فوکوس به trigger، `safe-area-inset-bottom` روی پدینگ شیت.
- برای `danger: true` فوکوس اولیه روی Cancel نه Confirm.

#### 5) Validation ثبت
- `createField` از قبل `error` دارد ولی صفحه ثبت استفاده نمی‌کند.
- باید `aria-invalid`، `aria-describedby`، و فوکوس روی اولین فیلد نامعتبر ست شود.

#### 6) UI Kit زنده
- Kit فعلی کلاس‌ها را duplicate کرده؛ با تغییر `classes.js` همگام نمی‌ماند.
- Kit باید از `ui` recipes و در حالت ایده‌آل از factories در `components.js` رندر شود.

---

## P1 — UX و یکپارچگی سیستم

| # | مشکل | اصلاح |
|---|------|--------|
| 7 | تاریخ شمسی به‌صورت متن آزاد `YYYY-MM-DD` | Date stepper / picker؛ ISO زیر پوسته |
| 8 | آمار ماه کامل روی صفحه ثبت، تمرکز فرم را می‌دزدد | هدر آمار فقط روی `#/month`؛ روی ثبت هدر فشرده یا بدون آمار |
| 9 | Badgeها با `amber/sky/teal` خام؛ `text-white` vs `text-text-inverse` | توکن semantic برای badge و danger |
| 10 | primary در دارک از navy به mint عوض می‌شود | ثابت نگه داشتن chrome navy؛ accent/success جدا |
| 11 | تغییر تم در `<select>` قبل از Save اعمال می‌شود | Preview تا Save، یا autosave تم |
| 12 | `label` تم به `#pf-theme` وصل نیست | `for="pf-theme"` |
| 13 | `theme-color` متا همیشه navy روشن | به‌روزرسانی در `applyTheme` |
| 14 | خروجی ماه وقتی لیست خالی است؛ empty بدون CTA | مخفی/تأیید خروجی؛ دکمه «ثبت اولین رکورد» |
| 15 | توست خطا `aria-live="polite"` است | برای error از `assertive` استفاده شود |

---

## P2 — پرداخت و بهداشت مقیاس

- یکدست‌سازی مقادیر خام مثل `py-3.5` / `gap-1.5` / `h-16` با توکن فاصله یا مستندسازی استثنا
- حذف یا استفاده واقعی از `--header-offset`, `btnIcon`, `skeleton-pulse`
- `w-full` به‌عنوان modifier، نه پیش‌فرض `btnPrimary` / `btnDanger`
- نشانگر فعال BottomNav (نوار زیر آیکن یا پیل پس‌زمینه)
- `role="list"` برای کارت‌های ماه؛ affordance حذف واضح‌تر (نه فقط ghost قرمز)
- کاهش `font-family … !important` در base layer مگر برای override ضروری آیکون

---

## بازبینی صفحه‌به‌صفحه

```mermaid
flowchart LR
  Month[MonthList] --> Register[RegisterForm]
  Register --> Month
  Month --> Export[ExportJSONCSV]
  Notes[NotesChecklist]
  Profile[ProfileSettings]
  Profile --> Register
```

### ماه (`src/pages/month.js`)
- Prev/Next بدون برچسب ماه در toolbar (وابسته به sticky header)
- Export حتی با لیست خالی دیده می‌شود
- Empty state بدون CTA مستقیم به `#/register`
- لیست کارت‌ها بدون `role="list"` (برخلاف یادداشت‌ها)

### ثبت (`src/pages/register.js`)
- لیبل تاریخ با فرمت لاتین؛ ورودی متن آزاد پرخطا است
- `type="time"` در موبایل اغلب chrome LTR دارد
- پیش‌نمایش زنده نقطه قوت UX است و باید حفظ شود
- هدر آمار ماه بالای فرم تمرکز را کم می‌کند

### یادآور / یادداشت (`src/pages/reminders.js`)
- الگوی فرم→لیست خوب است
- آیتم بدون چک‌باکس راهی برای done ندارد
- نام «یادآور» بیش از checklist واقعی وعده می‌دهد (نگاه کنید به PRD US-5)

### پروفایل (`src/pages/profile.js`)
- جداسازی danger zone خوب است
- `currencyLabel` و `timeStepMinutes` در مدل هستند ولی در UI نیستند
- تم قبل از Save اعمال می‌شود و با ذخیره ممکن است desync شود

---

## شکاف UI Kit در برابر اپ واقعی

| در اپ | در `uikit.html` |
|--------|------------------|
| recipes از `classes.js` | کلاس‌های duplicate |
| Ghost / icon / switch / checkbox / textarea | ناقص یا غایب |
| Field error / disabled / loading button | غایب |
| Empty / toast / sheet / loader | غایب |
| BottomNav + sticky stats | فقط chip استاتیک |
| Badge dark variants | فقط light |

**قانون:** UI Kit باید mirror زنده `src/ui` باشد، نه صفحه دموی جدا.

---

## ترتیب پیشنهادی اصلاح UI (هم‌راستا با PRD)

1. P0 کامل (کنتراست، RTL switch، sheet a11y، validation، safe-area، Kit)
2. P1 مرتبط با محصول: تاریخ stepper، استراتژی هدر، empty CTA، توست assertive، تم
3. P2 پرداخت مقیاس و nav indicator

پیاده‌سازی کد این اصلاحات خارج از اسکوپ این سند است و باید پس از تأیید PRD به‌صورت فاز جدا انجام شود.

# PRD محصول — Overtime PWA v1.1

**وضعیت:** Approved for documentation / Ready for implementation planning  
**تاریخ:** 2026-07-24  
**پایه:** v1.0.0 (local-first PWA)  
**مرجع UI:** [`design-audit.md`](./design-audit.md)

---

## 1. مشکل و هدف

کاربر باید در کمتر از ۹۰ ثانیه نرخ ساعتی را تنظیم کند، اضافهکاری را بدون خطای تاریخ ثبت کند، به مبلغ ماه اعتماد کند، و داده را از دست ندهد.

### هدف v1.1
- فعال‌سازی معنادار (نرخ > 0)
- یکپارچگی تاریخی مبلغ (snapshot)
- دوام داده (backup/restore)
- صداقت UX (نام درست چک‌لیست + تاریخ شمسی قابل‌استفاده)

### غیرهدف (Out of scope)
- بک‌اند / همگام‌سازی ابری
- چندکاربره / احراز هویت
- اتصال حقوق‌ودستمزد سازمانی
- گزارش PDF پیچیده

---

## 2. پرسونا و Jobs To Be Done

### پرسونا
کارگر/کارمند ساعتی فارسی‌زبان که ماه را شمسی می‌بیند و می‌خواهد قبل از تسویه، طلب اضافهکاری را بداند و فایل ماه را به حسابداری/خودش بدهد.

### JTBD اصلی
1. ثبت سریع شیفت بعد از کار
2. دیدن جمع ساعات و مبلغ ماه در یک نگاه
3. خروجی ماه برای بایگانی یا ارسال

### JTBD فرعی
- تنظیم قوانین پرداخت (نرخ / ضریب تعطیل)
- چک‌لیست شخصی کار (نه لزوماً نوتیفیکیشن سیستم)

---

## 3. تصمیم‌های محصول ثابت

| موضوع | تصمیم v1.1 |
|--------|------------|
| یادآورها | Rename به «یادداشت / چک‌لیست»؛ نوتیفیکیشن واقعی = Should بعدی |
| مبلغ | Snapshot روی هر رکورد در create/update |
| واحد پول UI | تومان ثابت؛ ویرایشگر ارز = Could |
| تعطیل overnight | همچنان all-or-nothing؛ split ساعاتی = Could |

---

## 4. اولویت‌بندی قابلیت‌ها

### Must
1. Onboarding نرخ (و نام اختیاری) در اولین ورود
2. Snapshot مبلغ/نرخ روی create/update + مهاجرت رکوردهای قدیمی
3. پشتیبان‌گیری و بازیابی کامل JSON از پروفایل
4. ورودی تاریخ شمسی غیرمتنی (stepper سال/ماه/روز)
5. Rename یادآور → یادداشت/چک‌لیست + کپی صادقانه

### Should
6. هشدار همپوشانی زمانی همان روز
7. بعد از ذخیره، پرش به ماهِ همان رکورد
8. CSV با BOM UTF-8 و هدر فارسی + خلاصه
9. آرشیو/فیلتر یادداشت‌های انجام‌شده + ویرایش
10. بنر اعتماد: «داده فقط روی این دستگاه»

### Could
11. تقویم تعطیلات ایران برای پیشنهاد `isHoliday`
12. قالب شیفت
13. گزارش PDF
14. نوتیفیکیشن زمان‌دار
15. چند نرخ / چند کارفرما

---

## 5. User Stories + Acceptance Criteria (Must)

### US-1 — Onboarding نرخ
**داستان:** به‌عنوان کاربر جدید، قبل از ثبت معنادار، نرخ ساعتی‌ام را تنظیم می‌کنم.

**Acceptance Criteria**
- اگر `hourlyRate === 0` و `meta.onboardingDone` نیست، بعد از boot یک صفحه setup نشان داده شود.
- فیلدها: نرخ (اجباری > 0)، نام نمایشی (اختیاری)، ضریب تعطیل (پیش‌فرض ۱.۵).
- ذخیره → `api.updateSettings` + `meta.onboardingDone = true`.
- دکمه «بعداً» مجاز است و tracked می‌شود؛ کاربر به اپ می‌رود ولی تیپ نرخ روی ثبت می‌ماند.
- بعد از ذخیره موفق، preview ثبت و آمار هدر از نرخ جدید استفاده کنند.
- کپی واحد پول: تومان (تا وقتی ویرایشگر ارز اضافه شود).

### US-2 — Snapshot مبلغ روی رکورد
**داستان:** وقتی نرخ را عوض می‌کنم، مبلغ ماه‌های قبلی نباید بی‌صدا عوض شود.

**Acceptance Criteria**
- روی `createOvertime` / `updateOvertime` این فیلدها ذخیره شوند: `rateApplied`, `multiplierApplied`, `normalHours`, `holidayHours`, `amount`.
- `enrich`, `monthStats`, export JSON/CSV برای رکوردهای دارای snapshot از مقادیر ذخیره‌شده استفاده کنند.
- رکوردهای قدیمی بدون snapshot: یک‌بار با تنظیمات فعلی محاسبه و migrate شوند (روی init یا اولین خواندن).
- در پروفایل کپی واضح باشد: «نرخ جدید فقط روی ثبت‌های بعدی اثر دارد».
- تغییر settings نباید `monthStats` رکوردهای snapshot‌شده را عوض کند.

### US-3 — Backup و Restore
**داستان:** اگر مرورگر را پاک کردم یا گوشی عوض شد، داده‌ام را برمی‌گردانم.

**Acceptance Criteria**
- در پروفایل: «خروجی پشتیبان» → JSON کامل (`settings`, `overtimes`, `reminders`, `meta`).
- «بازیابی از فایل» با تأیید؛ جایگزینی کامل کلیدهای `ow_*`؛ سپس refresh UI.
- فایل نامعتبر → toast خطا و بدون نوشتن ناقص.
- قبل از «پاک‌سازی همه داده‌ها»، CTA ثانویه: «اول پشتیبان بگیر».

### US-4 — Jalali date stepper
**داستان:** تاریخ را بدون تایپ `1405-05-02` انتخاب می‌کنم.

**Acceptance Criteria**
- کنترل اصلی ثبت: stepper یا picker سال/ماه/روز شمسی.
- خروجی داخلی همچنان `dateJalali` معتبر با همان قواعد `parseJalali`.
- پیش‌فرض = امروز دستگاه؛ در ویرایش = تاریخ رکورد.
- متن آزاد فقط fallback پیشرفته (مخفی یا ثانویه)، نه ورودی پیش‌فرض.
- تاریخ نامعتبر قابل submit نیست.

### US-5 — Rename به یادداشت/چک‌لیست
**داستان:** می‌فهمم این بخش اعلان سیستمی نیست؛ یک چک‌لیست محلی است.

**Acceptance Criteria**
- لیبل BottomNav و عناوین صفحه به «یادداشت» (یا «چک‌لیست») تغییر کند.
- متن کمکی صریحاً بگوید اعلان push/سیستمی ندارد.
- برای آیتم بدون چک‌باکس: یا همیشه امکان mark-done باشد، یا در UI توضیح داده شود که فقط متن است.
- آیکن می‌تواند بماند، ولی کپی باید صادقانه باشد.

---

## 6. تغییرات مدل داده

### Overtime (v2)
```json
{
  "id": "ot_…",
  "dateJalali": "1405-05-02",
  "startTime": "18:00",
  "endTime": "21:30",
  "isHoliday": false,
  "note": "",
  "rateApplied": 150000,
  "multiplierApplied": 1.5,
  "normalHours": 3.5,
  "holidayHours": 0,
  "amount": 525000,
  "createdAt": "ISO",
  "updatedAt": "ISO"
}
```

### Meta
- `meta.version` → `2`
- فیلدهای جدید: `onboardingDone` (boolean), `onboardingSkippedAt` (ISO | null)
- مسیر migrate در [`src/api/api.js`](../src/api/api.js)

### Backup schema
```json
{
  "app": "overtime-pwa",
  "schemaVersion": 2,
  "exportedAt": "ISO",
  "settings": {},
  "overtimes": [],
  "reminders": [],
  "meta": {}
}
```

---

## 7. Should — معیار پذیرش کوتاه

### US-6 همپوشانی و ماه صحیح
- اگر همان `dateJalali` بازه زمانی همپوشان دارد → BottomSheet Continue/Cancel.
- بعد از create/update، `selectedMonth` = ماه همان رکورد، سپس `#/month`.
- `#/register?id=missing` → empty error + لینک ثبت جدید (نه فرم create بی‌صدا).

### US-7 CSV اکسل‌پسند
- شروع فایل با UTF-8 BOM.
- هدر ستون‌ها فارسی.
- خلاصه مطابق `monthStats` در انتهای فایل یا بخش جدا.
- ماه خالی: تأیید «رکوردی نیست؛ باز هم خروجی؟».

### US-8 اعتماد داده
- بنر یک‌خطی در پروفایل یا اولین ورود: «داده‌ها فقط روی این دستگاه ذخیره می‌شوند».

---

## 8. متریک موفقیت v1.1

| متریک | تعریف | هدف |
|--------|--------|------|
| Time-to-first-value | Launch تا (نرخ > 0 + ≥1 رکورد) | ≤ ۹۰ثانیه میانه |
| Setup completion | `hourlyRate > 0` در جلسه اول | ≥ ۷۰٪ |
| Validation error rate | Submitهای نامعتبر ثبت / کل تلاش | < ۱۵٪ |
| Backup adoption | ≥1 backup در ماه بین کاربران فعال | ≥ ۳۰٪ |
| Calc trust | شکایت/ریست بعد از تغییر نرخ | کاهش کیفی محسوس |

---

## 9. ریسک‌های محاسباتی و پوشش PRD

| ریسک | رفتار فعلی | پوشش v1.1 |
|------|------------|-----------|
| `end === start` → ۲۴ ساعت | مجاز در `calc.js` | هشدار تأیید در UI قبل از ذخیره |
| Overnight + تعطیل | تمام مدت تعطیل یا عادی | بدون تغییر (Could بعدی) |
| مبلغ فقط derived | با عوض شدن نرخ تاریخ عوض می‌شود | Snapshot Must |
| `formatMoney` گرد صحیح | ممکن است با اعشار داخلی فرق کند | هم‌ترازی با `amount` ذخیره‌شده |
| از دست رفتن localStorage | بدون بازیابی | Backup/Restore Must |

---

## 10. ترتیب پیاده‌سازی پیشنهادی

1. **Design P0** از [`design-audit.md`](./design-audit.md) (کنتراست، RTL switch، sheet a11y، validation، safe-area)
2. **Onboarding + snapshot + migrate**
3. **Backup/restore**
4. **Jalali stepper + استراتژی هدر** (آمار فقط روی ماه)
5. **Rename checklist + CSV BOM + empty CTA**
6. **UI Kit زنده از `classes.js` + به‌روزرسانی changelog/status**

---

## 11. وابستگی‌ها و فایل‌های کلیدی

| حوزه | فایل‌ها |
|------|---------|
| داده / migrate | `src/api/api.js`, `src/core/storage.js`, `src/core/calc.js` |
| تاریخ | `src/core/jalali.js`, `src/pages/register.js` |
| شل / تم | `src/ui/shell.js`, `src/core/theme.js`, `src/router.js` |
| یادداشت | `src/pages/reminders.js`, `src/ui/shell.js` (nav label) |
| پشتیبان | `src/pages/profile.js`, `src/api/api.js` |
| UI polish | `src/css/main.css`, `src/ui/components.js`, `src/ui/feedback.js`, `uikit.html` |

---

## 12. تعریف Done برای v1.1

- [ ] همه ACهای US-1 تا US-5 پاس
- [ ] migrate نسخه ۲ روی داده موجود بدون از دست رفتن رکورد
- [ ] backup/restore round-trip تست‌شده
- [ ] P0 دیزاین‌آدیت بسته شده یا با ticket صریح باقی‌مانده
- [ ] `changelog.md` و `project_status.md` به 1.1.0 به‌روز شده

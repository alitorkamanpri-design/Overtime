# وضعیت پروژه — Overtime PWA

**نسخه:** 1.2.1  
**تاریخ به‌روزرسانی:** 2026-08-25  
**وضعیت کلی:** v1.2 بک‌اند محلی + PWA + تم طلایی‌مشکی + پشتیبان JSON  
**مرجع:** [`docs/PRD-v1.1.md`](docs/PRD-v1.1.md) · [`docs/design-audit.md`](docs/design-audit.md)

## مستندات کلیدی

| سند | کاربرد |
|-----|--------|
| [`promt.md`](promt.md) | قوانین توسعه AI/انسان |
| [`project_guide.md`](project_guide.md) | معماری و فازها |
| [`docs/design-audit.md`](docs/design-audit.md) | فیدبک UI / Design System P0–P2 |
| [`docs/PRD-v1.1.md`](docs/PRD-v1.1.md) | نیازمندی‌های محصول v1.1 |
| [`changelog.md`](changelog.md) | تاریخچه تغییرات |

## تکمیل‌شده

### v1.0
اسکفولد، ثبت/لیست/یادداشت/پروفایل، PWA، calc، api محلی

### v1.1
| حوزه | وضعیت |
|------|--------|
| Design P0 (کنتراست، RTL switch، sheet a11y، validation، safe-area) | انجام شد |
| Onboarding نرخ | انجام شد |
| Snapshot مبلغ + migrate v2 | انجام شد |
| Backup / Restore | انجام شد |
| Jalali stepper | انجام شد |
| هدر آمار فقط روی ماه | انجام شد |
| Rename به یادداشت | انجام شد |
| CSV BOM + empty CTA + overlap warning | انجام شد |
| UI Kit زنده | انجام شد |
| Build + تست api v1.1 | موفق |

### v1.2
| حوزه | وضعیت |
|------|--------|
| بک‌اند IndexedDB روی دستگاه | انجام شد |
| persist() + آینه OPFS | انجام شد |
| مهاجرت از localStorage | انجام شد |
| نصب PWA (prompt / iOS guide) | انجام شد |
| Manifest + SW آفلاین کامل‌تر | انجام شد |
| فیکس انتخابگر تم پروفایل | انجام شد |
| تست calc/backend/api | انجام شد |

### v1.2.1
| حوزه | وضعیت |
|------|--------|
| فقط دو دکمه پشتیبان JSON + ادغام فایل | انجام شد |
| تم تاریک طلایی/مشکی و روشن کرم/سرمه‌ای | انجام شد |
| پاپ‌آپ بروزرسانی ۱.۲ یک‌بار در هر نسخه | انجام شد |
| `ali.md` راهنمای بک‌اند/PWA | انجام شد |

## اجرای محلی

```bash
npm run dev
```

- اپ: `http://localhost:3000/Overtime/`
- UI Kit: `http://localhost:3000/Overtime/uikit.html`
- Onboarding: اولین ورود با نرخ صفر → `#/onboarding`
- نصب PWA: در Chromium روی localhost دکمه نصب در پروفایل / بنر ماه

## بدهی بعدی (Should/Could باقی‌مانده)

- فیلتر/آرشیو یادداشت‌های انجام‌شده + ویرایش متن
- تقویم تعطیلات ایران
- قالب شیفت / PDF / نوتیفیکیشن
- همگام‌سازی ابری بین چند دستگاه (عمداً خارج از v1.2)

## نکات برای AI بعدی

1. قبل از فیچر جدید، PRD و design-audit را بخوان.
2. فقط از `api.js` برای داده استفاده کن؛ مبلغ از snapshot خوانده می‌شود.
3. منبع حقیقت داده: `src/backend` (IndexedDB). UI به storage خام دست نزند.
4. توکن جدید را اول در `@theme` اضافه کن.
5. UI Kit باید از `classes.js` تغذیه شود.
6. بعد از تغییر، `changelog.md` و این فایل را آپدیت کن.

# علی — بک‌اند محلی و PWA اضافهکاری

این فایل برای خودت است تا بعداً روی سیستم بخوانی: چه چیزی در نسخه ۱.۲ ساخته شد و داده چطور روی گوشی می‌ماند.

## مشکل قبلی

تا قبل از این نسخه، اپ فقط در **localStorage مرورگر** می‌نوشت. یعنی:

- با پاک کردن داده کروم/سافاری، اضافهکاری‌ها می‌پرید
- نصب روی صفحه اصلی هم هنوز به حافظهٔ همان مرورگر وابسته بود
- PWA ناقص بود (آیکون و SW بود، ولی نصب و ذخیره پایدار کامل نبود)

## بک‌اند روی گوشی (`src/backend`)

UI هنوز فقط از `src/api/api.js` می‌خواند. پشت آن یک بک‌اند محلی است:

| لایه | نقش |
|------|------|
| **IndexedDB** | پایگاه اصلی روی دستگاه (`overtime-device-db`) |
| **persist()** | از سیستم می‌خواهد این داده را مثل داده اپ پاک نکند |
| **OPFS** | یک فایل آینه `overtime-backend.json` داخل Origin Private File System |
| **localStorage** | فقط مهاجرت داده قدیمی + fallback اگر IndexedDB نباشد |

کلیدها همان‌اند: `ow_settings`, `ow_overtimes`, `ow_reminders`, `ow_meta`.

اولین اجرا اگر IndexedDB خالی باشد، دادهٔ قبلی localStorage خودکار منتقل می‌شود و بعد از نوشتن موفق، کلیدهای قدیمی پاک می‌شوند.

## PWA

- `public/manifest.webmanifest`: `standalone`، RTL، آیکون ۱۹۲/۵۱۲
- Service Worker با `vite-plugin-pwa` شل اپ را آفلاین می‌کند
- نصب از بنر ماه یا دکمه پروفایل (در iPhone: Share → Add to Home Screen)
- **Share Target:** فایل JSON را می‌توان با Share به اپ فرستاد (`/Overtime/share-backup`)
- **File Handler:** باز کردن `.json` با این اپ (مرورگرهایی که پشتیبانی کنند)

داده کاربر داخل Cache API نیست؛ کش فقط برای فایل‌های برنامه است. پاپ‌آپ «بروزرسانی نسخه ۱.۲» فقط کش شل را پاک می‌کند، IndexedDB را نه.

## پشتیبان JSON

در پروفایل فقط دو دکمه است:

1. **پشتیبان‌گیری** → فایل `overtime-backup-….json`
2. **افزودن بک‌آپ** → همان فایل را می‌خواند و رکوردها را **اضافه/ادغام** می‌کند (هم‌شناسه به‌روز می‌شود، رکورد جدید اضافه می‌شود)

ساختار فایل:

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

## تم

- روشن: کرم / سرمه‌ای
- تاریک: **طلایی و مشکی**
- سوئیچ در پروفایل: سیستم / روشن / تاریک

## پاپ‌آپ بروزرسانی

- شناسه در کد: `UPDATE_NOTICE_ID = "1.2"` (`src/core/version.js`)
- فقط وقتی `meta.lastSeenUpdateNotice` با این شناسه فرق دارد نشان داده می‌شود
- دکمه «اعمال بروزرسانی»: دیده شدن را در IndexedDB ذخیره می‌کند، کش SW را پاک می‌کند، صفحه را رفرش می‌کند
- تا وقتی شناسه را به نسخه بعد (مثلاً `1.3`) عوض نکنی، دوباره نمی‌آید

## مسیرهای مهم

- بک‌اند: `src/backend/`
- API: `src/api/api.js`
- نصب: `src/pwa/install.js`
- کش/شیر: `src/pwa/incoming.js`, `public/share-handler.js`
- تم: `src/css/main.css`

## دستورات

```bash
npm run dev      # http://localhost:3000/Overtime/
npm run build
npm run preview
npm test
```

بعد از `build`، روی GitHub Pages مسیر پایه `/Overtime/` است.

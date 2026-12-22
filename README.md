# داروخانه خودرو — فروشگاه لوازم یدکی

فروشگاه کامل (فروشگاه مشتری + پنل مدیریت + API) روی یک بک‌اند واحد NestJS و PostgreSQL.
اسناد طراحی: [`docs/ADMIN-PANEL-SPEC.md`](docs/ADMIN-PANEL-SPEC.md) و [`docs/auto-parts-store-stack.md`](docs/auto-parts-store-stack.md).

## ساختار مونوریپو

| مسیر | توضیح |
|---|---|
| `apps/storefront` | فروشگاه مشتری — Next.js، صفحه اصلی از CMS، فهرست/جزئیات محصول، سبد خرید سرور، فرم همکاری عمده |
| `apps/admin` | پنل مدیریت فارسی — ۲۵ صفحه؛ داده از API می‌خواند و ذخیره می‌کند (دیگر localStorage منبع حقیقت نیست) |
| `apps/api` | API واحد NestJS — کاتالوگ، محتوا/CMS، سبد، احراز هویت کارکنان، CRUD کامل پنل، ماتریس دسترسی نقش‌ها، رسانه |
| `packages/contracts` | تایپ‌های TypeScript تولیدشده از OpenAPI API (`openapi.json`) |
| `docs` | مشخصات پنل و استک |

هر دو فرانت‌اند، درخواست‌های مرورگر را از مسیر `/api/*` (و در پنل، عکس‌های کاتالوگ از `/products/*` و `/hero/*`) به API پروکسی می‌کنند؛ در نتیجه کوکی سبد و نشست ورود روی همان دامنه خودشان می‌مانند.

## ورود به پنل

- صفحه ورود پنل با شماره موبایل و گذرواژه کارمند وارد می‌شود (نشست ۷ روزه با کوکی `dk_staff`).
- در دیتابیس محلیِ seed، حساب مالک: `09120000001` — گذرواژه از متغیر `ADMIN_PASSWORD` هنگام seed خوانده می‌شود (پیش‌فرض نمونه در `.env.example`).
- نقش‌ها (مالک، فروش، انبار، پشتیبانی، حسابداری، محتوا) طبق ماتریس دسترسی در پنل محدود می‌شوند.

## اجرا

پیش‌نیاز: Node ‎≥20.9 و pnpm (از طریق corepack).

```bash
corepack enable
pnpm install

# ۱) دیتابیس — یا Postgres واقعی (docker/docker-compose.yml) یا دیتابیس embedded محلی:
pnpm --filter api db:local        # Postgres تعبیه‌شده روی پورت 5434 (فقط توسعه)

# ۲) متغیرهای API (یک بار):
cp apps/api/.env.example apps/api/.env   # DATABASE_URL و ADMIN_PASSWORD و ... را تنظیم کنید

# ۳) مایگریشن و داده نمونه:
pnpm --filter api db:migrate     # روی Postgres واقعی: prisma migrate deploy
pnpm --filter api build          # ساخت کلاینت Prisma + بیلد
pnpm --filter api db:seed

# ۴) اجرا:
pnpm --filter api start          # http://localhost:4000  (API داکس: /docs)
pnpm --filter storefront start   # http://localhost:3001  (بعد از build)
pnpm --filter admin start        # http://localhost:3000  (بعد از build)
```

حالت توسعه: به‌جای `start` از `dev` هر اپ استفاده کنید؛ برای پنل `pnpm dev:admin` هم هست.
متغیرهای پروکسی (اختیاری): `API_INTERNAL_URL` برای هر دو فرانت و `STOREFRONT_INTERNAL_URL` برای پنل — پیش‌فرض روی `127.0.0.1` پورت‌های ۴۰۰۰/۳۰۰۱.

بازتولید قراردادها بعد از تغییر API:

```bash
pnpm --filter api build && pnpm --filter api openapi   # apps/api/openapi.json
apps/api/node_modules/.bin/openapi-typescript apps/api/openapi.json -o packages/contracts/src/index.ts
```

## وضعیت فعلی و محدودیت‌های صادقانه

- **پرداخت آنلاین هنوز وصل نشده است.** سبد خرید روی سرور ذخیره می‌شود و قیمت/موجودی زنده است، اما دکمه پرداخت در فروشگاه عمداً غیرفعال است تا سفارش «پرداخت‌نشده جعلی» ساخته نشود. درگاه (زیبال/زرین‌پال) و ثبت سفارش مشتری گام بعدی است.
- ثبت درخواست همکاری عمده از فروشگاه کار می‌کند و در پنل بخش «همکاری عمده» دیده/تأیید می‌شود؛ تأیید، حساب عمده (مشتری) می‌سازد.
- CMS پنل (هیرو، بنرها، اطلاعیه، متن‌ها، FAQ، تم، نسخه‌ها) روی همان داده‌ای اثر می‌گذارد که فروشگاه نمایش می‌دهد؛ انتشار نسخه از پنل انجام می‌شود و کش فروشگاه با `POST /internal/revalidate` (توکن `REVALIDATE_SECRET`) تازه می‌شود.
- عکس‌های نمونه کاتالوگ در `apps/storefront/public/products` و عکس‌های هیرو در `public/hero` هستند؛ تصاویر آپلودشده از پنل روی API در مسیر `/media` ذخیره می‌شوند.
- `pnpm lint` ریشه هر سه اپ را lint می‌کند (پنل چند هشدار جزئی قدیمی دارد، خطای lint ندارد).

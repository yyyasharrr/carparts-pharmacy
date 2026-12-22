# داروخانه خودرو — فروشگاه لوازم یدکی

مسیر توسعه: **پنل‌اول** (ابتدا پنل مدیریت + API، سپس فروشگاه مشتری روی داده واقعی).
اسناد: [`docs/ADMIN-PANEL-SPEC.md`](docs/ADMIN-PANEL-SPEC.md) و [`docs/auto-parts-store-stack.md`](docs/auto-parts-store-stack.md).

## ساختار
- `apps/admin` — پنل مدیریت اختصاصی (Next.js، فارسی/راست‌چین، ۱۰ بخش)
- `docs` — مشخصات پنل و استک پروژه

این بخش‌ها در برنامه هستند ولی هنوز در این ریپازیتوری قرار نگرفته‌اند:
- `apps/api` — بک‌اند واحد NestJS (پیشوند `api/v1`)
- `apps/storefront` — فروشگاه مشتری (فاز ۲)
- `packages/ui` — کامپوننت‌های مشترک آینده

## وضعیت داده
پنل فعلاً به هیچ سروری وصل نیست و صفحه ورود ندارد. با داده نمونه شروع می‌شود و تغییرات فقط در `localStorage` همان مرورگر ذخیره می‌شوند.

## اجرا
```bash
corepack enable                  # یا: npm install -g pnpm
pnpm install --frozen-lockfile
pnpm dev:admin                   # http://localhost:3000
```

نسخه production:
```bash
pnpm build
pnpm --filter admin start        # http://localhost:3000
```

دستور `pnpm infra:up` سرویس‌های postgres، redis و meilisearch را با Docker بالا می‌آورد. پنل فعلاً از آن‌ها استفاده نمی‌کند.

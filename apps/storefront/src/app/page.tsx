import Link from "next/link";
import {
  ArrowLeft,
  BatteryCharging,
  Building2,
  CheckCircle2,
  Cog,
  Disc3,
  Filter,
  Gauge,
  Lightbulb,
  Package,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { fetchHome, fetchProducts, type CategoryDto } from "../lib/api";
import { formatNum } from "../lib/format";
import { Faq } from "../components/faq";
import { Garage } from "../components/garage";
import { Hero } from "../components/hero";
import { ProductCard } from "../components/product-card";

function categoryIcon(name: string): LucideIcon {
  if (/ترمز|لنت|دیسک/.test(name)) return Disc3;
  if (/موتور|تایمینگ|تسمه/.test(name)) return Cog;
  if (/برق|باتری/.test(name)) return BatteryCharging;
  if (/چراغ|بدنه/.test(name)) return Lightbulb;
  if (/فیلتر/.test(name)) return Filter;
  if (/تعلیق|جلوبندی|کمک/.test(name)) return Gauge;
  return Package;
}

function BannerStrip({
  banners,
  compact = false,
}: {
  banners: ReturnType<typeof Object> extends never ? never : import("../lib/api").HomeDto["banners"];
  compact?: boolean;
}) {
  if (!banners.length) return null;
  return (
    <div className="space-y-3">
      {banners.map((b) => (
        <a
          key={b.id}
          href={b.href}
          className="group flex items-center justify-between gap-4 overflow-hidden rounded-[1.5rem] p-5 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          style={{
            background: `linear-gradient(120deg, hsl(${b.hue} 65% 42%), hsl(${(b.hue + 45) % 360} 62% 30%))`,
          }}
        >
          <span className="min-w-0">
            <span className={`block font-black ${compact ? "text-base sm:text-lg" : "text-lg sm:text-2xl"}`}>{b.title}</span>
            {b.buttonText ? <span className="mt-1 block text-sm text-white/80">{b.buttonText}</span> : null}
          </span>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/40 transition group-hover:bg-white/30">
            <ArrowLeft className="h-5 w-5" />
          </span>
        </a>
      ))}
    </div>
  );
}

function CategorySection({ categories }: { categories: CategoryDto[] }) {
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black">دسته‌بندی‌های اصلی</h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">از سیستم ترمز تا برق و باتری؛ قطعه‌ها بر اساس کارکرد خودرو مرتب شده‌اند.</p>
        </div>
        <Link href="/products" className="hidden shrink-0 items-center gap-1 text-sm font-bold text-emerald-700 hover:underline sm:inline-flex dark:text-emerald-400">
          همه محصولات <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c, i) => {
          const Icon = categoryIcon(c.name);
          return (
            <Link
              key={c.slug}
              href={`/products?category=${encodeURIComponent(c.slug)}`}
              className="group rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md sm:p-5 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-emerald-700"
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ background: `hsl(${(i * 47 + 150) % 360} 55% 42%)` }}
              >
                {c.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.imageUrl} alt="" className="h-full w-full rounded-2xl object-cover" />
                ) : (
                  <Icon className="h-6 w-6" />
                )}
              </span>
              <span className="mt-3 block font-extrabold group-hover:text-emerald-700 dark:group-hover:text-emerald-400">{c.name}</span>
              <span className="mt-0.5 block text-xs text-neutral-400">{formatNum(c.productCount)} قطعه</span>
              {c.children.length ? (
                <span className="mt-2 line-clamp-1 block text-[11px] text-neutral-400">{c.children.map((x) => x.name).join("، ")}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [home, bestsellers] = await Promise.all([
    fetchHome(),
    fetchProducts({ sort: "bestselling", pageSize: 12 }),
  ]);

  const belowHero = home.banners.filter((b) => b.placement === "BELOW_HERO");
  const between = home.banners.filter((b) => b.placement === "BETWEEN_PRODUCTS");
  const sectionBanner = between.length ? between : home.banners.filter((b) => b.placement !== "BELOW_HERO" && b.placement !== "ABOVE_FOOTER");

  const rendered = home.sections.map((section) => {
    switch (section.key) {
      case "hero":
        return (
          <div key={section.key} className="space-y-3">
            <Hero slides={home.heroSlides} theme={home.theme} vehicles={home.vehicles} />
            {belowHero.length ? (
              <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <BannerStrip banners={belowHero} compact />
              </div>
            ) : null}
          </div>
        );
      case "announcement":
        return null;
      case "categories":
        return <CategorySection key={section.key} categories={home.categories} />;
      case "garage":
        return (
          <div key={section.key} className="mx-auto max-w-7xl px-4 sm:px-6">
            <Garage vehicles={home.vehicles} />
          </div>
        );
      case "bestsellers":
        return (
          <section key={section.key} className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black">پرفروش‌ترین محصولات</h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">انتخاب اول تعمیرگاه‌ها و راننده‌ها؛ با موجودی و قیمت زنده از فروشگاه.</p>
              </div>
              <Link href="/products?sort=bestselling" className="hidden shrink-0 items-center gap-1 text-sm font-bold text-emerald-700 hover:underline sm:inline-flex dark:text-emerald-400">
                مشاهده همه <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
            {bestsellers.items.length ? (
              <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {bestsellers.items.slice(0, 8).map((p) => (
                  <ProductCard key={p.slug} product={p} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center dark:border-neutral-700 dark:bg-neutral-900">
                <Package className="mx-auto h-10 w-10 text-neutral-300" />
                <p className="mt-3 font-bold">در حال حاضر محصول فعالی برای نمایش نیست</p>
                <p className="mt-1 text-sm text-neutral-400">کاتالوگ از پنل مدیریت پر می‌شود؛ صفحه اصلی آماده انتشار است.</p>
              </div>
            )}
          </section>
        );
      case "banner1":
        return sectionBanner.length ? (
          <div key={section.key} className="mx-auto max-w-7xl px-4 sm:px-6">
            <BannerStrip banners={sectionBanner} />
          </div>
        ) : null;
      case "wholesaleCta":
        return (
          <section key={section.key} className="mx-auto max-w-7xl px-4 sm:px-6">
            <div
              className="relative overflow-hidden rounded-[1.75rem] p-6 text-white shadow-lg sm:p-8"
              style={{ background: `linear-gradient(120deg, #111827 0%, ${home.theme.primary} 130%)` }}
            >
              <Building2 className="pointer-events-none absolute -left-8 -top-8 h-44 w-44 text-white/10" />
              <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
                <div>
                  <h2 className="text-2xl font-black sm:text-3xl">تعمیرکار و فروشگاه قطعه هستید؟</h2>
                  <p className="mt-2 max-w-2xl leading-8 text-white/80">
                    پس از تأیید مدارک، قیمت‌های عمده و واحدهای فروش بسته‌ای (بسته، کارتن و…) برای حساب شما فعال می‌شود. پرداخت سفارش عمده پیش از ارسال، آنلاین یا با حواله بانکی انجام می‌شود؛ فروش نسیه نداریم.
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
                    <li className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> قیمت عمده جداگانه</li>
                    <li className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-emerald-300" /> ارسال سریع بین‌شهری</li>
                    <li className="inline-flex items-center gap-1.5"><Wrench className="h-4 w-4 text-emerald-300" /> پشتیبانی فنی قطعه</li>
                  </ul>
                </div>
                <Link href="/wholesale" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-extrabold shadow-lg transition hover:-translate-y-0.5" style={{ color: home.theme.button }}>
                  ثبت درخواست همکاری عمده <ArrowLeft className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </section>
        );
      case "brands":
        return home.brands.length ? (
          <section key={section.key} className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="mb-4 text-2xl font-black">برندهای موجود</h2>
            <div className="flex flex-wrap gap-2">
              {home.brands.map((b) => (
                <Link
                  key={b.slug}
                  href={`/products?brand=${encodeURIComponent(b.slug)}`}
                  className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold shadow-sm transition hover:border-emerald-400 hover:text-emerald-700 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:text-emerald-400"
                >
                  {b.name} <span className="font-medium text-neutral-400">({formatNum(b.productCount)})</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null;
      case "faq":
        return home.faqs.length ? (
          <section key={section.key} id="faq" className="mx-auto max-w-7xl scroll-mt-36 px-4 sm:px-6">
            <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
              <div>
                <h2 className="text-2xl font-black">پرسش‌های متداول</h2>
                <p className="mt-2 text-sm leading-7 text-neutral-500 dark:text-neutral-400">
                  پاسخ خرید، سازگاری قطعه، ارسال و مرجوعی. برای مشاوره انتخاب قطعه با فروشگاه تماس بگیرید.
                </p>
              </div>
              <Faq items={home.faqs} />
            </div>
          </section>
        ) : null;
      default:
        return null;
    }
  });

  return <div className="space-y-12 pb-4 pt-0 [&>*:not(:first-child)]:mt-12">{rendered}</div>;
}

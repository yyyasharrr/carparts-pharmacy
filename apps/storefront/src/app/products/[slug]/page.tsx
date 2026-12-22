import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Barcode, Car, CheckCircle2, ChevronLeft, ShieldCheck } from "lucide-react";
import { fetchProduct, fetchProducts } from "../../../lib/api";
import { ProductCard } from "../../../components/product-card";
import { ProductBuyBox, ProductGallery } from "../../../components/product-detail";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProduct(decodeURIComponent(slug));
  if (!product) return { title: "قطعه پیدا نشد" };
  return {
    title: `${product.name} | داروخانه خودرو`,
    description: `${product.brand.name} — ${product.category.name} — کد ${product.sku}`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProduct(decodeURIComponent(slug));
  if (!product) notFound();

  const related = await fetchProducts({
    category: product.category.slug,
    pageSize: 4,
  });
  const relatedItems = related.items.filter((p) => p.slug !== product.slug).slice(0, 4);

  const specs: Array<[string, string]> = [
    ["برند", product.brand.name],
    ["دسته‌بندی", product.category.name],
    ["کد کالا (SKU)", product.sku],
    ["شماره فنی", product.partNumber || "—"],
    ["بارکد", product.barcode || "—"],
    ["وضعیت کالا", product.condition === "USED" ? "استوک" : "نو"],
    ["گارانتی", product.warranty || "—"],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-neutral-400" aria-label="بردکرامب">
        <Link href="/" className="hover:text-emerald-700">خانه</Link>
        <ChevronLeft className="h-3.5 w-3.5" />
        <Link href="/products" className="hover:text-emerald-700">محصولات</Link>
        <ChevronLeft className="h-3.5 w-3.5" />
        <Link href={`/products?category=${encodeURIComponent(product.category.slug)}`} className="hover:text-emerald-700">
          {product.category.name}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5" />
        <span className="font-bold text-neutral-600 dark:text-neutral-300">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <ProductGallery product={product} />
        <div>
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
            {product.brand.name} <span className="font-medium text-neutral-400">— {product.category.name}</span>
          </p>
          <h1 className="mt-2 text-3xl font-black leading-snug">{product.name}</h1>
          <p className="mt-2 text-sm text-neutral-500">
            کد کالا: <span dir="ltr" className="font-bold">{product.sku}</span>
            {product.partNumber ? (
              <>
                {" "}· شماره فنی: <span dir="ltr" className="font-bold">{product.partNumber}</span>
              </>
            ) : null}
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4" /> {product.warranty || "گارانتی اصالت و سلامت فیزیکی"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5 font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              <Barcode className="h-4 w-4" /> {product.barcode || product.sku}
            </span>
          </div>

          <div className="mt-6">
            <ProductBuyBox product={product} />
          </div>

          <div className="mt-5 rounded-3xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="flex items-center gap-2 font-extrabold">
              <Car className="h-5 w-5 text-emerald-700 dark:text-emerald-400" /> سازگار با خودروها
            </h2>
            {product.vehicles.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.vehicles.map((v) => (
                  <Link
                    key={v.slug}
                    href={`/products?vehicle=${encodeURIComponent(v.slug)}`}
                    className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-bold hover:bg-emerald-50 hover:text-emerald-800 dark:bg-neutral-800 dark:hover:bg-emerald-900/40"
                  >
                    {v.title}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-neutral-400">سازگاری خودرو برای این قطعه ثبت نشده است؛ قبل از خرید با فروشگاه چک کنید.</p>
            )}
            {product.oemCodes.length ? (
              <>
                <h3 className="mt-5 font-extrabold">شماره‌های OEM و جایگزین</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {product.oemCodes.map((code) => (
                    <span key={code} dir="ltr" className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                      {code}
                    </span>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <section className="mt-10 rounded-[1.75rem] border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-xl font-black">مشخصات کالا</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {specs.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-neutral-100 pb-2.5 dark:border-neutral-800">
              <dt className="text-neutral-400">{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex items-start gap-2 text-xs leading-6 text-neutral-400">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          برای اطمینان از سازگاری، شماره فنی روی قطعه فعلی خودرو را با شماره فنی و OEM این صفحه مقایسه کنید؛ در صورت تردید، خودروی خود را در بخش «خودروی من» انتخاب کنید یا با پشتیبانی تماس بگیرید.
        </p>
      </section>

      {relatedItems.length ? (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-black">قطعه‌های مرتبط</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedItems.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

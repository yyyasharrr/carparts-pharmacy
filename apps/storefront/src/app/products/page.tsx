import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { fetchHome, fetchProducts, type CategoryDto } from "../../lib/api";
import { formatNum } from "../../lib/format";
import { ProductCard } from "../../components/product-card";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function flatten(categories: CategoryDto[], depth = 0): Array<{ item: CategoryDto; depth: number }> {
  return categories.flatMap((c) => [{ item: c, depth }, ...flatten(c.children, depth + 1)]);
}

const SORTS = [
  { value: "bestselling", label: "پرفروش‌ترین" },
  { value: "newest", label: "جدیدترین" },
  { value: "price-asc", label: "ارزان‌ترین" },
  { value: "price-desc", label: "گران‌ترین" },
] as const;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = first(sp.q).trim();
  const category = first(sp.category);
  const brand = first(sp.brand);
  const sortRaw = first(sp.sort);
  const sort = SORTS.some((s) => s.value === sortRaw) ? (sortRaw as (typeof SORTS)[number]["value"]) : "bestselling";
  const page = Math.max(1, Number.parseInt(first(sp.page) || "1", 10) || 1);
  const inStock = first(sp.inStock) === "true";
  const cookieStore = await cookies();
  const vehicle = first(sp.vehicle) || decodeURIComponent(cookieStore.get("dk_vehicle")?.value ?? "");

  const [home, result] = await Promise.all([
    fetchHome(),
    fetchProducts({ q: q || undefined, category: category || undefined, brand: brand || undefined, vehicle: vehicle || undefined, sort, page, pageSize: 24, inStock: inStock || undefined }),
  ]);

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (brand) params.set("brand", brand);
    if (vehicle && first(sp.vehicle)) params.set("vehicle", vehicle);
    if (sort !== "bestselling") params.set("sort", sort);
    if (inStock) params.set("inStock", "true");
    params.set("page", String(p));
    return `/products?${params.toString()}`;
  };
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const flatCategories = flatten(home.categories);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-black sm:text-3xl">
        {q ? `نتایج جست‌وجو برای «${q}»` : category ? home.categories.find((c) => c.slug === category)?.name ?? "محصولات" : "همه محصولات"}
      </h1>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        {formatNum(result.total)} قطعه
        {vehicle ? ` سازگار با ${home.vehicles.find((v) => v.slug === vehicle)?.make ?? ""} ${home.vehicles.find((v) => v.slug === vehicle)?.model ?? ""}` : ""}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-5">
          <form action="/products" method="get" className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <label className="block text-sm font-bold">
              جست‌وجو
              <span className="mt-2 flex overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-700">
                <input name="q" defaultValue={q} placeholder="نام قطعه، کد فنی، OEM…" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none" />
                <button className="bg-emerald-600 px-3 text-white" aria-label="جست‌وجو">
                  <Search className="h-4 w-4" />
                </button>
              </span>
            </label>
            <label className="mt-4 block text-sm font-bold">
              خودروی من
              <select name="vehicle" defaultValue={vehicle} className="mt-2 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800">
                <option value="">همه خودروها</option>
                {home.vehicles.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.make} {v.model}{v.trim ? ` — ${v.trim}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-4 block text-sm font-bold">
              مرتب‌سازی
              <select name="sort" defaultValue={sort} className="mt-2 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none dark:border-neutral-700 dark:bg-neutral-800">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" name="inStock" value="true" defaultChecked={inStock} className="h-4 w-4 accent-emerald-600" />
              فقط موجودها
            </label>
            {category ? <input type="hidden" name="category" value={category} /> : null}
            {brand ? <input type="hidden" name="brand" value={brand} /> : null}
            <button className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700">اعمال فیلتر</button>
            <Link href="/products" className="mt-2 block text-center text-xs font-medium text-neutral-400 hover:text-neutral-700">
              پاک کردن فیلترها
            </Link>
          </form>

          <div className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="font-extrabold">دسته‌بندی‌ها</h2>
            <ul className="mt-3 space-y-1 text-sm">
              <li>
                <Link href={`/products${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={!category ? "block rounded-lg bg-emerald-50 px-2 py-1.5 font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "block rounded-lg px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"}>
                  همه دسته‌ها
                </Link>
              </li>
              {flatCategories.map(({ item: c, depth }) => (
                <li key={c.slug}>
                  <Link
                    href={`/products?category=${encodeURIComponent(c.slug)}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 ${category === c.slug ? "bg-emerald-50 font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : ""}`}
                    style={{ marginRight: depth * 14 }}
                  >
                    <span>{c.name}</span>
                    <span className="text-[11px] text-neutral-400">{formatNum(c.productCount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {home.brands.length ? (
            <div className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <h2 className="font-extrabold">برندها</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {home.brands.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/products?brand=${encodeURIComponent(b.slug)}`}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${brand === b.slug ? "bg-emerald-600 text-white" : "bg-neutral-100 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-neutral-800 dark:hover:bg-emerald-900/40"}`}
                  >
                    {b.name}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </aside>

        <div>
          {result.items.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center dark:border-neutral-700 dark:bg-neutral-900">
              <Search className="mx-auto h-10 w-10 text-neutral-300" />
              <p className="mt-3 font-extrabold">قطعه‌ای پیدا نشد</p>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-neutral-400">
                عبارت دیگری مثل شماره فنی یا OEM را امتحان کنید، یا خودروی خود را تغییر دهید. اگر قطعه‌ای لازم دارید که در کاتالوگ نیست، با فروشگاه تماس بگیرید.
              </p>
              <Link href="/products" className="mt-4 inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
                مشاهده همه محصولات <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-8 flex items-center justify-center gap-2" aria-label="صفحه‌بندی">
              <Link href={pageHref(Math.max(1, page - 1))} className={`inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm font-bold dark:border-neutral-700 dark:bg-neutral-900 ${page <= 1 ? "pointer-events-none opacity-40" : ""}`}>
                <ArrowRight className="h-4 w-4" /> قبلی
              </Link>
              <span className="px-2 text-sm text-neutral-500">
                صفحه {formatNum(page)} از {formatNum(totalPages)}
              </span>
              <Link href={pageHref(Math.min(totalPages, page + 1))} className={`inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm font-bold dark:border-neutral-700 dark:bg-neutral-900 ${page >= totalPages ? "pointer-events-none opacity-40" : ""}`}>
                بعدی <ArrowLeft className="h-4 w-4" />
              </Link>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
